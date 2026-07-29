import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Trophy, Flame, Calendar, Award, ArrowUpRight, ShieldCheck } from 'lucide-react';
import LeagueBadge from './LeagueBadge';

export const LeagueHistory = ({ history = [], className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!history || history.length === 0) {
    return (
      <div className={`p-6 rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 text-center ${className}`}>
        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center mx-auto mb-2 text-amber-500 dark:text-amber-400">
          <Trophy size={20} />
        </div>
        <h5 className="text-sm font-bold text-slate-900 dark:text-white mb-1">First Yearly Season</h5>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
          You are competing in your first yearly season! Completed season archives will appear here after the January 1st yearly reset.
        </p>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm dark:shadow-md ${className}`}>
      {/* Collapsible Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Trophy size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Yearly Season Archives</h4>
            <span className="text-xs text-slate-500 dark:text-slate-400">{history.length} completed season(s) recorded</span>
          </div>
        </div>

        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={18} className="text-slate-400" />
        </motion.div>
      </button>

      {/* Accordion Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            {history.map((seasonItem, idx) => (
              <div
                key={seasonItem.year || idx}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <LeagueBadge league={seasonItem.highestLeague} size="md" showStars={false} />
                  <div>
                    <span className="text-xs font-extrabold uppercase text-amber-600 dark:text-amber-400 tracking-wider">
                      {seasonItem.year} Season
                    </span>
                    <h5 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                      Highest Rank: {typeof seasonItem.highestLeague === 'object' ? seasonItem.highestLeague.name : seasonItem.highestLeagueId}
                    </h5>
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>Total XP: <strong className="text-slate-900 dark:text-white">{seasonItem.totalXP}</strong></span>
                      <span>•</span>
                      <span>Promotions: <strong className="text-emerald-600 dark:text-emerald-400">{seasonItem.leaguePromotions || 0}</strong></span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center w-full sm:w-auto border-t sm:border-t-0 border-slate-200 dark:border-slate-800 pt-2 sm:pt-0">
                  <div className="bg-white dark:bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold block">Peak XP</span>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{seasonItem.highestXP}</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold block">Max Streak</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{seasonItem.highestStreak || 0}d</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold block">Active Days</span>
                    <span className="text-xs font-bold text-purple-600 dark:text-purple-400">{seasonItem.daysActive || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LeagueHistory;
