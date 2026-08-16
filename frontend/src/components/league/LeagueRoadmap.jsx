import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, CheckCircle2, Trophy, Sparkles, MapPin } from 'lucide-react';
import LeagueBadge from './LeagueBadge';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

const LEAGUES_CONFIG = [
  { id: 'rookie_1', name: 'Rookie I', tier: 'Rookie', level: 1, minXP: 0, maxXP: 100, desc: 'The starting ground for every fitness journey.' },
  { id: 'rookie_2', name: 'Rookie II', tier: 'Rookie', level: 2, minXP: 101, maxXP: 200, desc: 'Building early momentum and habits.' },
  { id: 'rookie_3', name: 'Rookie III', tier: 'Rookie', level: 3, minXP: 201, maxXP: 300, desc: 'Establishing daily logging discipline.' },
  
  { id: 'lifter_1', name: 'Lifter I', tier: 'Lifter', level: 1, minXP: 301, maxXP: 450, desc: 'Stepping up workout intensity and focus.' },
  { id: 'lifter_2', name: 'Lifter II', tier: 'Lifter', level: 2, minXP: 451, maxXP: 600, desc: 'Consistently hitting workout and nutrition targets.' },
  { id: 'lifter_3', name: 'Lifter III', tier: 'Lifter', level: 3, minXP: 601, maxXP: 750, desc: 'Mastering training split execution.' },
  
  { id: 'athlete_1', name: 'Athlete I', tier: 'Athlete', level: 1, minXP: 751, maxXP: 950, desc: 'Demonstrating solid physical endurance and health.' },
  { id: 'athlete_2', name: 'Athlete II', tier: 'Athlete', level: 2, minXP: 951, maxXP: 1150, desc: 'Optimizing recovery, hydration, and sleep.' },
  { id: 'athlete_3', name: 'Athlete III', tier: 'Athlete', level: 3, minXP: 1151, maxXP: 1350, desc: 'Peak athletic habit integration.' },
  
  { id: 'warrior_1', name: 'Warrior I', tier: 'Warrior', level: 1, minXP: 1351, maxXP: 1600, desc: 'Relentless dedication and drive.' },
  { id: 'warrior_2', name: 'Warrior II', tier: 'Warrior', level: 2, minXP: 1601, maxXP: 1850, desc: 'Conquering long-term fitness goals.' },
  { id: 'warrior_3', name: 'Warrior III', tier: 'Warrior', level: 3, minXP: 1851, maxXP: 2100, desc: 'Ironclad discipline across months.' },
  
  { id: 'beast_1', name: 'Beast I', tier: 'Beast', level: 1, minXP: 2101, maxXP: 2400, desc: 'Unstoppable physical transformation.' },
  { id: 'beast_2', name: 'Beast II', tier: 'Beast', level: 2, minXP: 2401, maxXP: 2700, desc: 'Dominating workout and nutrition goals.' },
  { id: 'beast_3', name: 'Beast III', tier: 'Beast', level: 3, minXP: 2701, maxXP: 2999, desc: 'True elite beast status achieved.' },
  
  { id: 'titan_1', name: 'Titan I', tier: 'Titan', level: 1, minXP: 3000, maxXP: 3499, desc: 'Monumental dedication requiring months of consistency.' },
  { id: 'titan_2', name: 'Titan II', tier: 'Titan', level: 2, minXP: 3500, maxXP: 3999, desc: 'Inspiring leader in the fitness space.' },
  { id: 'titan_3', name: 'Titan III', tier: 'Titan', level: 3, minXP: 4000, maxXP: 4499, desc: 'Peak strength and endurance mastery.' },
  { id: 'titan_4', name: 'Titan IV', tier: 'Titan', level: 4, minXP: 4500, maxXP: 4999, desc: 'The highest pinnacle of Titan power.' },
  
  { id: 'alpha', name: 'Alpha', tier: 'Alpha', level: 1, minXP: 5000, maxXP: 5999, desc: 'Apex tier for highly committed athletes.' },
  { id: 'elite', name: 'Elite', tier: 'Elite', level: 1, minXP: 6000, maxXP: 7499, desc: 'World-class consistency and elite athletic status.' },
  { id: 'legend', name: 'Legend', tier: 'Legend', level: 1, minXP: 7500, maxXP: 8999, desc: 'Legendary fitness pioneer.' },
  { id: 'maxxfit_legend', name: 'MaxxFit Legend', tier: 'Legend', level: 2, minXP: 9000, maxXP: Infinity, desc: 'The ultimate rank. Accumulate ⭐ stars for every 100 XP indefinitely.' }
];

export const LeagueRoadmap = ({
  isOpen = false,
  onClose,
  currentXP = 0,
  currentLeagueId = 'rookie_1'
}) => {
  useBodyScrollLock(isOpen);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const content = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 dark:bg-slate-950/90 backdrop-blur-xl">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="relative w-full max-w-4xl max-h-[85vh] bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/90 border border-slate-200 dark:border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col overflow-hidden text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div>
              <span className="text-xs uppercase font-extrabold text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                <MapPin size={14} /> Official MaxxFit Progression Map
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                MaxxFit 23-Tier League Roadmap
              </h3>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Roadmap List */}
          <div
            className="overflow-y-auto space-y-3.5 no-scrollbar flex-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {LEAGUES_CONFIG.map((tier, idx) => {
              const isCurrent = currentXP >= tier.minXP && (currentXP <= tier.maxXP || tier.maxXP === Infinity);
              const isUnlocked = currentXP > tier.maxXP && tier.maxXP !== Infinity;
              const isLocked = currentXP < tier.minXP;

              return (
                <motion.div
                  key={tier.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-amber-500/10 dark:bg-gradient-to-r dark:from-amber-500/15 dark:via-purple-500/15 dark:to-slate-900 border-amber-500/60 ring-2 ring-amber-500/30 shadow-lg'
                      : isUnlocked
                      ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-emerald-500/30 text-slate-700 dark:text-slate-300'
                      : 'bg-slate-100/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800/80 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <LeagueBadge league={tier} xp={isCurrent ? currentXP : tier.minXP} size="md" showStars={false} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white leading-tight">{tier.name}</h4>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold uppercase tracking-wider border border-amber-500/40">
                            Current Rank
                          </span>
                        )}
                        {isUnlocked && (
                          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                            <CheckCircle2 size={13} /> Unlocked
                          </span>
                        )}
                        {isLocked && (
                          <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500 text-[11px] font-medium">
                            <Lock size={12} /> Locked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md">{tier.desc}</p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-800 pt-2 sm:pt-0 w-full sm:w-auto">
                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Required XP</span>
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                      {tier.maxXP === Infinity ? '9,000+ XP' : `${tier.minXP.toLocaleString()} – ${tier.maxXP.toLocaleString()} XP`}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(content, document.body);
};

export default LeagueRoadmap;
