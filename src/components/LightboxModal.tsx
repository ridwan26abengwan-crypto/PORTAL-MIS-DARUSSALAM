import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GalleryItem } from '../types/models';

interface LightboxModalProps {
  items: GalleryItem[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function LightboxModal({ items, currentIndex, onClose, onNavigate }: LightboxModalProps) {
  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < items.length;
  const current = isOpen ? items[currentIndex] : null;

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((currentIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((currentIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, currentIndex, items.length, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {isOpen && current && currentIndex !== null && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/90">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup lightbox"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onNavigate((currentIndex - 1 + items.length) % items.length)}
              aria-label="Foto sebelumnya"
              className="absolute left-3 sm:left-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="max-w-4xl w-full flex flex-col items-center"
          >
            {current.mediaType === 'video' ? (
              <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
                <iframe
                  src={current.mediaUrl}
                  title={current.title}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <img
                src={current.mediaUrl}
                alt={current.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain rounded-xl shadow-2xl"
              />
            )}
            <div className="mt-4 text-center text-white">
              <h3 className="text-base sm:text-lg font-semibold">{current.title}</h3>
              <p className="text-xs text-slate-300 mt-1">
                {current.category} · {currentIndex + 1} dari {items.length}
              </p>
            </div>
          </motion.div>

          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onNavigate((currentIndex + 1) % items.length)}
              aria-label="Foto berikutnya"
              className="absolute right-3 sm:right-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
