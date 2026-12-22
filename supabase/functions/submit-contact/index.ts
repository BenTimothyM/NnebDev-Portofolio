// Supabase Edge Function: submit-contact
// Reads contact_settings server-side (never exposing access_key to clients),
// enforces validation + honeypot + basic cooldown, logs backup to messages,
// and forwards to the configured external provider.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const payload = await req.json();

    // Honeypot: silently accept bot submissions without storing or forwarding
    if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
      return jsonResponse({ ok: true, delivery_status: 'delivered' }, 200);
    }

    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const message = typeof payload.message === 'string' ? payload.message.trim() : '';

    if (name.length < 2 || name.length > 120) {
      return jsonResponse({ error: 'Name must be between 2 and 120 characters.' }, 400);
    }
    if (!EMAIL_RE.test(email) || email.length > 254) {
      return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
    }
    if (message.length < 10 || message.length > 4000) {
      return jsonResponse({ error: 'Message must be between 10 and 4000 characters.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server configuration missing.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Basic anti-spam cooldown: max 3 submissions per email within 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: recentCount } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', tenMinutesAgo);

    if ((recentCount ?? 0) >= 3) {
      return jsonResponse({ error: 'Too many messages sent recently. Please try again later.' }, 429);
    }

    const { data: settings } = await supabase
      .from('contact_settings')
      .select('provider, action_url, access_key, subject')
      .eq('id', 1)
      .maybeSingle();

    let deliveryStatus: 'delivered' | 'failed_external' | 'saved_only' = 'saved_only';

    if (settings && isSafeHttpUrl(settings.action_url)) {
      const provider = (settings.provider || '').toLowerCase();
      const canForward =
        provider === 'web3forms' ? Boolean(settings.access_key?.trim()) : true;

      if (canForward) {
        try {
          const forwardBody: Record<string, string> = {
            name,
            email,
            message,
            subject: settings.subject || 'New Portfolio Inquiry',
          };
          if (settings.access_key?.trim()) {
            forwardBody.access_key = settings.access_key.trim();
          }

          const res = await fetch(settings.action_url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(forwardBody),
            signal: AbortSignal.timeout(8000),
          });

          deliveryStatus = res.ok ? 'delivered' : 'failed_external';
        } catch {
          deliveryStatus = 'failed_external';
        }
      }
    }

    const { error: insertError } = await supabase.from('messages').insert({
      name,
      email,
      message,
      delivery_status: deliveryStatus,
    });

    if (insertError) {
      return jsonResponse({ error: 'Failed to save message.' }, 500);
    }

    return jsonResponse({ ok: true, delivery_status: deliveryStatus }, 200);
  } catch {
    return jsonResponse({ error: 'Invalid request payload.' }, 400);
  }
});
