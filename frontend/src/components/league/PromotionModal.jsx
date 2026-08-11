import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Sparkles, X, CheckCircle2, ArrowRight } from 'lucide-react';
import LeagueBadge from './LeagueBadge';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

export const PromotionModal = ({
  isOpen = false,
  onClose,
  promotionEvent = {}
}) => {
  useBodyScrollLock(isOpen);
  if (!isOpen) return null;

  const newLeague = promotionEvent.newLeague || promotionEvent.newLeagueId || 'Rookie II';
  const oldLeague = promotionEvent.oldLeague || promotionEvent.oldLeagueId || 'Rookie I';
  const xp = promotionEvent.xpAtEvent || 0;

  const modalContent = (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="relative w-full max-w-md my-auto bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/90 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-2xl overflow-hidden max-h-[90vh] flex flex-col justify-between"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Confetti & Particle Glow Layer */}
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Icon Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider mb-4">
            <Sparkles size={14} /> League Promotion Unlocked!
          </div>

          {/* Animated Badge Scale */}
          <div className="my-6 flex justify-center">
            <motion.div
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1.15, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.1 }}
            >
              <LeagueBadge league={newLeague} xp={xp} size="xl" />
            </motion.div>
          </div>

          {/* Title & Tier Transition */}
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            PROMOTED TO {typeof newLeague === 'object' ? newLeague.name?.toUpperCase() : String(newLeague).toUpperCase()}!
          </h3>

          <div className="flex items-center justify-center gap-2 text-sm text-slate-700 dark:text-slate-300 mb-6 bg-slate-100 dark:bg-slate-800/50 py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 w-max mx-auto shadow-sm">
            <span className="text-slate-500 dark:text-slate-400">{typeof oldLeague === 'object' ? oldLeague.name : oldLeague}</span>
            <ArrowRight size={14} className="text-amber-500 dark:text-amber-400" />
            <span className="font-bold text-amber-600 dark:text-amber-400">{typeof newLeague === 'object' ? newLeague.name : newLeague}</span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs mx-auto mb-6">
            Congratulations! Your consistent daily dedication has earned you a new rank in the MaxxFit League rankings.
          </p>

          <button
            onClick={onClose}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            Awesome! Keep Pushing
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default PromotionModal;
