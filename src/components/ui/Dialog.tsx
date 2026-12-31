import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
  maxWidthClass = 'max-w-2xl',
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/78 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`${maxWidthClass} w-full max-h-[88vh] flex flex-col rounded-xl bg-[#0F141D] border border-white/[0.14] shadow-2xl shadow-black/60 overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
              <div className="space-y-1 min-w-0">
                {kicker && <div className="text-xs text-slate-400">{kicker}</div>}
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                aria-label={`Close ${title}`}
                onClick={onClose}
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-5 flex-1">{children}</div>

            {footer && (
              <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0B0F17] flex flex-wrap items-center justify-between gap-3">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
