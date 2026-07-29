import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Sparkles, X, Award, CheckCircle2, Flame, Star } from 'lucide-react';

export const AchievementUnlockModal = ({
  isOpen = false,
  onClose,
  achievement = {}
}) => {
  if (!isOpen || !achievement) return null;

  const rarityColors = {
    Common: 'from-blue-600/30 to-indigo-900/40 border-blue-500/50 text-blue-400',
    Rare: 'from-purple-600/30 to-purple-900/40 border-purple-500/50 text-purple-400',
    Epic: 'from-amber-500/30 to-yellow-800/40 border-amber-500/50 text-amber-400',
    Legendary: 'from-yellow-400/40 via-amber-600/50 to-neutral-900/90 border-yellow-400 text-yellow-300'
  };

  const rarity = achievement.rarity || 'Rare';
  const colorConfig = rarityColors[rarity] || rarityColors.Rare;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="relative w-full max-w-md bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/90 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-2xl overflow-hidden"
        >
          {/* Confetti Glow */}
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Badge & Category */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider mb-4">
            <Sparkles size={14} /> {rarity} Achievement Unlocked!
          </div>

          {/* Icon Badge */}
          <div className="my-6 flex justify-center">
            <motion.div
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1.15, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.1 }}
              className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${colorConfig} border flex items-center justify-center shadow-2xl relative`}
            >
              <Trophy size={48} className="drop-shadow-md z-10" />
            </motion.div>
          </div>

          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            {achievement.title || 'Milestone Achieved'}
          </h3>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs mx-auto mb-6 leading-relaxed">
            {achievement.desc || 'You have successfully unlocked a new progression achievement in MaxxFit!'}
          </p>

          <button
            onClick={onClose}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            Awesome! Continue
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AchievementUnlockModal;
