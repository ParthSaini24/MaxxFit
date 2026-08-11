import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Sparkles, CheckCircle2, Shield, Flame, X, ArrowRight } from 'lucide-react';
import leagueService from '../../services/leagueService';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

export const LeagueWelcomeModal = ({
  isOpen = false,
  onClose
}) => {
  useBodyScrollLock(isOpen);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleDismiss = async () => {
    setLoading(true);
    try {
      await leagueService.dismissIntro();
    } catch (err) {
      console.warn('Could not persist dismiss intro preference:', err);
    } finally {
      setLoading(false);
      onClose();
    }
  };

  const modalContent = (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleDismiss();
        }}
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="relative w-full max-w-lg my-auto bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/90 border border-slate-200 dark:border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden text-left max-h-[90vh] flex flex-col justify-between"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Ambient Glow */}
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-56 h-56 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Badge & Header */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider mb-4">
            <Trophy size={14} /> Welcome to MaxxFit Leagues
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            Climb the Ranks & Earn XP Daily
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            Welcome to the MaxxFit yearly progression system! Transform your daily fitness consistency into rank progression across 23 competitive league tiers.
          </p>

          {/* Key Rules Cards */}
          <div className="space-y-3 mb-6">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                <Sparkles size={18} />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">Daily Midnight XP Engine</h5>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  XP is calculated automatically every night after midnight based on your completed workouts (+20), calories (+20), water (+10), and sleep (+2).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <Flame size={18} />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">30+ Day Streak Bonuses</h5>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Maintain a 30+ day workout streak to unlock a powerful +50 XP bonus reward every single day!
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
                <Trophy size={18} />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">Reach MaxxFit Legend (9000+ XP)</h5>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Advance through Rookie, Lifter, Athlete, Warrior, Beast, Titan, Alpha, and Legend to reach MaxxFit Legend and collect ⭐ stars.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? 'Entering Leagues...' : 'Start My Progression Journey'}</span>
            <ArrowRight size={16} />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default LeagueWelcomeModal;
