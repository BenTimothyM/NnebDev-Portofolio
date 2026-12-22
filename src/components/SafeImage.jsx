import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { sanitizeHref } from '../lib/utils';

export function SafeImage({ src, alt, className = '', fallbackLabel = 'no image' }) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeHref(src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!safeSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel}
        className={`flex flex-col items-center justify-center gap-1.5 bg-surface-raised text-muted ${className}`}
      >
        <ImageOff className="h-5 w-5" />
        <span className="type-mono-sm lowercase">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt || ''}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
