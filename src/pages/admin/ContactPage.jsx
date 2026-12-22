import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Inbox, Save, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS } from '../../hooks/usePortfolioData';
import { formatDate, isValidHttpUrl } from '../../lib/utils';
import { AdminTableSkeleton } from '../../components/Skeletons';

const STATUS_STYLES = {
  delivered: 'border-success text-success',
  failed_external: 'border-danger text-danger',
  saved_only: 'border-warning text-warning',
};

export function ContactPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState('inbox');

  const settingsQuery = useQuery({
    queryKey: QUERY_KEYS.contactSettings,
    queryFn: async () => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('contact_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const messagesQuery = useQuery({
    queryKey: QUERY_KEYS.messages,
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const [form, setForm] = useState({
    provider: 'web3forms',
    action_url: 'https://api.web3forms.com/submit',
    access_key: '',
    subject: 'New Portfolio Inquiry',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settingsQuery.data) {
      setForm({
        provider: settingsQuery.data.provider || 'web3forms',
        action_url: settingsQuery.data.action_url || '',
        access_key: settingsQuery.data.access_key || '',
        subject: settingsQuery.data.subject || '',
      });
    }
  }, [settingsQuery.data]);

  const handleSaveSettings = async (event) => {
    event.preventDefault();
    if (form.action_url.trim() && !isValidHttpUrl(form.action_url)) {
      toast.error('Action URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('contact_settings').upsert({
        id: 1,
        provider: form.provider.trim(),
        action_url: form.action_url.trim(),
        access_key: form.access_key.trim(),
        subject: form.subject.trim(),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      qc.invalidateQueries({ queryKey: QUERY_KEYS.contactSettings });
      toast.success('Contact settings saved.');
    } catch (err) {
      toast.error(err.message || 'Failed to save contact settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (msg) => {
    const { error } = await supabase
      .from('messages')
      .update({ is_read: !msg.is_read })
      .eq('id', msg.id);
    if (error) {
      toast.error(error.message || 'Failed to update message.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.messages });
    qc.invalidateQueries({ queryKey: ['admin_counts'] });
  };

  const handleDeleteMessage = async (id) => {
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Failed to delete message.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.messages });
    qc.invalidateQueries({ queryKey: ['admin_counts'] });
    toast.success('Message deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">contact & inbox</h1>
      </div>

      <div className="flex gap-1 border-b border-hairline pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'inbox'}
          onClick={() => setTab('inbox')}
          className={`inline-flex items-center gap-1.5 rounded-xs border px-3 py-1.5 text-[13px] font-medium ${
            tab === 'inbox'
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-hairline bg-surface text-ink hover:bg-surface-raised'
          }`}
        >
          <Inbox className="h-3.5 w-3.5" />
          inbox ({(messagesQuery.data || []).length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'settings'}
          onClick={() => setTab('settings')}
          className={`inline-flex items-center gap-1.5 rounded-xs border px-3 py-1.5 text-[13px] font-medium ${
            tab === 'settings'
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-hairline bg-surface text-ink hover:bg-surface-raised'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          provider settings
        </button>
      </div>

      {tab === 'inbox' ? (
        messagesQuery.isLoading ? (
          <AdminTableSkeleton rows={4} />
        ) : (messagesQuery.data || []).length === 0 ? (
          <div className="card p-6 text-center text-[13px] text-muted">
            No messages received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {messagesQuery.data.map((msg) => (
              <article
                key={msg.id}
                className={`card space-y-3 p-5 ${!msg.is_read ? 'border-l-2 border-l-ink' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="type-h3 text-ink">{msg.name}</h3>
                      <span
                        className={`type-badge rounded-none border px-1.5 py-0.5 ${
                          STATUS_STYLES[msg.delivery_status] || 'border-hairline text-muted'
                        }`}
                      >
                        {msg.delivery_status}
                      </span>
                      {!msg.is_read && (
                        <span className="type-badge rounded-none bg-accent px-1.5 py-0.5 text-accent-fg">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="type-mono-sm text-muted">
                      {msg.email} · {formatDate(msg.created_at)}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleMarkRead(msg)}
                      className="btn-ghost text-[12px]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {msg.is_read ? 'mark unread' : 'mark read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMessage(msg.id)}
                      className="btn-ghost text-danger"
                      aria-label={`Delete message from ${msg.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[14px] leading-relaxed text-ink whitespace-pre-line">
                  {msg.message}
                </p>
              </article>
            ))}
          </div>
        )
      ) : settingsQuery.isLoading ? (
        <AdminTableSkeleton rows={3} />
      ) : (
        <form onSubmit={handleSaveSettings} className="card space-y-4 p-6">
          <p className="text-[13px] text-muted">
            These settings are stored securely and read only by the{' '}
            <code className="font-mono">submit-contact</code> Edge Function. The{' '}
            <code className="font-mono">access_key</code> is never exposed to public visitors.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="type-label text-ink">provider</span>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                placeholder="web3forms / formspree"
                className="input"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="type-label text-ink">subject</span>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="input"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="type-label text-ink">action url</span>
            <input
              type="url"
              value={form.action_url}
              onChange={(e) => setForm((f) => ({ ...f, action_url: e.target.value }))}
              placeholder="https://api.web3forms.com/submit"
              className="input font-mono text-[13px]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="type-label text-ink">access key (server-side only)</span>
            <input
              type="password"
              value={form.access_key}
              onChange={(e) => setForm((f) => ({ ...f, access_key: e.target.value }))}
              placeholder="Leave blank if provider does not require a key"
              className="input font-mono text-[13px]"
            />
          </label>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-3.5 w-3.5" />
            {saving ? 'saving...' : 'save settings'}
          </button>
        </form>
      )}
    </div>
  );
}
