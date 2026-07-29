import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, TrendingDown, AlertTriangle, X } from 'lucide-react';
import LeagueBadge from './LeagueBadge';

/**
 * Animated Floating XP Toast Notification
 */
export const FloatingXpToast = ({
  show = false,
  message = '',
  xpAmount = 0,
  onClose
}) => {
  if (!show) return null;

  const isPositive = xpAmount >= 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-2xl backdrop-blur-xl max-w-sm"
      >
        <div className={`p-2 rounded-xl ${isPositive ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/20 text-red-600 dark:text-red-400'}`}>
          {isPositive ? <Sparkles size={18} /> : <TrendingDown size={18} />}
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-bold ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {isPositive ? `+${xpAmount} XP` : `${xpAmount} XP`}
            </span>
          </div>
          <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-tight">{message}</p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Demotion Alert Notification Banner
 */
export const DemotionBanner = ({
  show = false,
  newLeague,
  onClose
}) => {
  if (!show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className="w-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/40 rounded-2xl p-4 mb-4 backdrop-blur-md flex items-center justify-between gap-4 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-red-500/20 text-red-600 dark:text-red-400">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h5 className="text-sm font-bold text-red-700 dark:text-red-300">League Demotion Alert</h5>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              Your rank was updated to <strong className="text-slate-900 dark:text-white">{typeof newLeague === 'object' ? newLeague.name : newLeague}</strong> due to missed daily goals. Keep logging daily to rank back up!
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default {
  FloatingXpToast,
  DemotionBanner
};
