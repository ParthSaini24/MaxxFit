import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Sparkles, X, Award, CheckCircle2, Flame, Star, Lock, Target, Shield, Zap, EyeOff, ArrowRight } from 'lucide-react';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import { getAchievementActionPath } from '../../utils/achievementUtils';

export const AchievementUnlockModal = ({
  isOpen = false,
  onClose,
  achievement = null
}) => {
  const navigate = useNavigate();
  useBodyScrollLock(isOpen && Boolean(achievement));
  if (!isOpen || !achievement) return null;

  const rarityColors = {
    Common: 'from-blue-600/30 to-indigo-900/40 border-blue-500/50 text-blue-400',
    Rare: 'from-purple-600/30 to-purple-900/40 border-purple-500/50 text-purple-400',
    Epic: 'from-amber-500/30 to-yellow-800/40 border-amber-500/50 text-amber-400',
    Legendary: 'from-yellow-400/40 via-amber-600/50 to-neutral-900/90 border-yellow-400 text-yellow-300'
  };

  const rarity = achievement.rarity || 'Common';
  const colorConfig = rarityColors[rarity] || rarityColors.Common;
  const isUnlocked = achievement.isUnlocked !== false;
  const IconComponent = achievement.icon || Trophy;
  const progress = achievement.progress !== undefined ? achievement.progress : (isUnlocked ? 100 : 0);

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
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="relative w-full max-w-md my-auto bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/95 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-2xl overflow-hidden max-h-[90vh] flex flex-col justify-between"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Confetti Glow */}
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
          >
            <X size={18} />
          </button>

          <div
            className="overflow-y-auto no-scrollbar flex-1 px-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {/* Badge & Category */}
            <div className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider mb-4 ${
              isUnlocked 
                ? 'bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}>
              {isUnlocked ? (
                <>
                  <Sparkles size={14} /> {rarity} Achievement Unlocked!
                </>
              ) : (
                <>
                  <Lock size={14} /> {rarity} Milestone ({progress}%)
                </>
              )}
            </div>

            {/* Icon Badge */}
            <div className="my-5 flex justify-center">
              <motion.div
                initial={{ scale: 0.6, rotate: -10 }}
                animate={{ scale: 1.1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.05 }}
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br ${
                  isUnlocked ? colorConfig : 'from-slate-700/40 to-slate-900/60 border-slate-700 text-slate-400'
                } border flex items-center justify-center shadow-2xl relative`}
              >
                {achievement.hidden && !isUnlocked ? (
                  <EyeOff size={42} className="drop-shadow-md z-10" />
                ) : (
                  <IconComponent size={42} className="drop-shadow-md z-10" />
                )}
              </motion.div>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
              {achievement.hidden && !isUnlocked ? 'Secret Milestone' : (achievement.title || 'Milestone Achieved')}
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs mx-auto mb-5 leading-relaxed">
              {achievement.hidden && !isUnlocked
                ? 'Keep working out, logging meals, hitting water goals, and maintaining streaks to discover this secret achievement!'
                : (achievement.desc || 'You have reached a progression milestone in MaxxFit!')}
            </p>

            {/* Progress Bar if Locked */}
            {!isUnlocked && !achievement.hidden && (
              <div className="mb-5 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-left">
                <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Current Progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
            {!isUnlocked ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-1/3 py-2.5 px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = getAchievementActionPath(achievement);
                    onClose();
                    navigate(target);
                  }}
                  className="w-2/3 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Work On Badge</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                Awesome! Continue
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default AchievementUnlockModal;
