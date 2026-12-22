const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeHref(value, { allowHash = false } = {}) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (allowHash && trimmed.startsWith('#') && !trimmed.includes(' ')) {
    return trimmed;
  }
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

export function isValidEmail(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

export function getStoragePathFromUrl(url, bucket = 'portfolio-assets') {
  if (typeof url !== 'string' || !url.trim()) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split('?')[0];
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

export function getDeviceType(userAgent = '', width = 1280) {
  const ua = String(userAgent).toLowerCase();
  if (/ipad|tablet/.test(ua) || (width >= 768 && width < 1024)) return 'tablet';
  if (/mobi|android|iphone|ipod/.test(ua) || width < 768) return 'mobile';
  return 'desktop';
}

export function getVisitorSession() {
  const key = 'nneb_visitor_session';
  try {
    let id = sessionStorage.getItem(key);
    if (!id || id.length < 8) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `s_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function parseLanguagesInput(value) {
  if (typeof value !== 'string') return [];
  const seen = new Set();
  const result = [];
  for (const part of value.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}
