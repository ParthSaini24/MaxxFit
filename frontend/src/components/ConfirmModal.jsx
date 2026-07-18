import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onCancel,
  isDestructive = true
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-md">
          {/* Backdrop Click to Close */}
          <div className="absolute inset-0" onClick={onClose}></div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md bg-navy-light/95 border border-gold/20 p-6 rounded-2xl shadow-2xl z-10 glass-panel space-y-6"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-snow-dim hover:text-snow hover:bg-navy/40 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            {/* Header Content */}
            <div className="flex gap-4">
              {isDestructive && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl shrink-0 h-11 w-11 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              )}
              <div className="space-y-1 text-left">
                <h3 className="text-lg font-bold text-snow">{title}</h3>
                <p className="text-xs text-snow-dim leading-relaxed">{message}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gold/5">
              <button
                onClick={onCancel || onClose}
                className="bg-navy-light/45 text-snow-dim hover:text-snow hover:bg-navy-light/65 text-xs font-semibold py-2.5 px-5 rounded-full border border-gold/10 hover:border-gold/20 transition-all cursor-pointer"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`text-xs font-bold py-2.5 px-5 rounded-full transition-all active:scale-95 cursor-pointer ${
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
