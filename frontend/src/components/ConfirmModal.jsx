import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onCancel,
  isDestructive = true,
  icon: IconComponent,
  children
}) {
  useBodyScrollLock(isOpen);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        if (onCancel) onCancel();
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onCancel]);

  const Icon = IconComponent || AlertTriangle;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-md">
          {/* Backdrop Click to Close */}
          <div className="absolute inset-0" onClick={onCancel || onClose}></div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: 'spring', duration: 0.25, bounce: 0.1 }}
            className="relative w-full max-w-md bg-navy-card dark:bg-navy-light/95 border border-gold/20 p-6 rounded-2xl shadow-2xl z-10 glass-panel space-y-5 max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            {/* Close Button */}
            <button
              onClick={onCancel || onClose}
              className="absolute top-4 right-4 p-2 text-snow-dim hover:text-snow hover:bg-navy/40 rounded-lg transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header Content */}
            <div className="flex gap-3.5 items-start">
              <div
                className={`p-2.5 rounded-xl shrink-0 h-11 w-11 flex items-center justify-center border ${
                  isDestructive
                    ? 'bg-red-500/10 border-red-500/20 text-red-500 dark:text-red-400'
                    : 'bg-gold/10 border-gold/20 text-gold'
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-left flex-1 pr-6">
                <h3 className="text-base sm:text-lg font-bold text-snow">{title}</h3>
                {message && <p className="text-xs text-snow-dim leading-relaxed">{message}</p>}
              </div>
            </div>

            {/* Optional Custom Content */}
            {children && <div className="space-y-3">{children}</div>}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-gold/10">
              <button
                type="button"
                onClick={onCancel || onClose}
                className="px-4 py-2 bg-navy-light/45 text-snow-dim rounded-xl hover:bg-navy-light/65 text-xs font-semibold cursor-pointer transition-all"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                }}
                className={`px-4 py-2 font-bold rounded-xl text-xs transition-all cursor-pointer ${
                  isDestructive
                    ? 'bg-red-950/20 border border-red-500/20 hover:border-red-500/50 text-red-400 hover:text-red-300 hover:bg-red-950/40'
                    : 'bg-gold/10 border border-gold/20 hover:border-gold/50 text-gold hover:text-gold-hover hover:bg-gold/20'
                }`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
