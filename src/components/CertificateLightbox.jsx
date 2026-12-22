import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SafeImage } from './SafeImage';

export function CertificateLightbox({ certificate, onClose, lenisRef }) {
  useEffect(() => {
    if (!certificate) return undefined;

    const lenis = lenisRef?.current;
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [certificate, onClose, lenisRef]);

  return (
    <AnimatePresence>
      {certificate && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={certificate.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ backgroundColor: 'rgba(15, 15, 16, 0.85)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xs border border-[#353536] bg-[#1D1D1E] text-[#F6F6F6] transition-colors hover:bg-[#29292A]"
          >
            <X className="h-5 w-5" />
          </button>

          <motion.div
            key="lightbox-panel"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] max-w-[82vw] flex-col rounded-xs border border-hairline bg-surface overflow-hidden"
          >
            <div className="flex items-center justify-center bg-bg">
              <SafeImage
                src={certificate.image_url}
                alt={certificate.title}
                fallbackLabel="proof unavailable"
                className="max-h-[70vh] max-w-[80vw] rounded-none object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-3">
              <div>
                <h3 className="type-h3 text-ink">{certificate.title}</h3>
                <p className="type-mono-sm text-muted">{certificate.year}</p>
              </div>
              <span className="type-badge border border-hairline bg-surface-raised px-2 py-0.5 text-ink">
                {certificate.type === 'achievement' ? 'ACHIEVEMENT' : 'CERT'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
