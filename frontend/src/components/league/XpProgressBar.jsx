import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy } from 'lucide-react';
import LeagueBadge from './LeagueBadge';

export const XpProgressBar = ({
  currentXP = 0,
  currentLeague,
  nextLeague,
  remainingXP = 0,
  progressPercentage = 0,
  className = ''
}) => {
  const isTopLeague = !nextLeague || currentXP >= 9000;
  const clampedProgress = Math.min(100, Math.max(0, progressPercentage));

  return (
    <div className={`w-full bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-5 backdrop-blur-md shadow-sm dark:shadow-lg overflow-hidden min-w-0 ${className}`}>
      {/* Header: Current Tier vs Next Tier Preview */}
      <div className="flex items-center justify-between mb-3 gap-2 sm:gap-4 min-w-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <LeagueBadge league={currentLeague} xp={currentXP} size="sm" showStars={false} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs uppercase font-semibold tracking-wider text-slate-500 dark:text-slate-400 block truncate">Current League</span>
            <h4 className="text-xs sm:text-base font-bold text-slate-900 dark:text-white leading-tight break-words">
              {typeof currentLeague === 'object' ? currentLeague.name : (currentLeague || 'Rookie I')}
            </h4>
          </div>
        </div>

        {/* Next League preview on right */}
        <div className="flex items-center gap-2 sm:gap-2.5 text-right min-w-0 flex-1 justify-end">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs uppercase font-semibold tracking-wider text-slate-500 dark:text-slate-400 block truncate">
              {isTopLeague ? 'Top Rank' : 'Next League'}
            </span>
            <h4 className="text-xs sm:text-base font-bold text-amber-600 dark:text-amber-400 leading-tight break-words">
              {isTopLeague ? 'MaxxFit Legend' : (nextLeague?.name || 'Next Tier')}
            </h4>
          </div>
          <LeagueBadge league={isTopLeague ? 'MaxxFit Legend' : nextLeague} size="sm" showStars={false} className="shrink-0" />
        </div>
      </div>

      {/* Main Bar Track */}
      <div className="relative w-full h-3.5 sm:h-5 bg-slate-200 dark:bg-slate-950 rounded-full overflow-hidden border border-slate-300 dark:border-slate-800 p-0.5 shadow-inner">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${isTopLeague ? 100 : clampedProgress}%` }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          className={`h-full rounded-full bg-gradient-to-r ${isTopLeague ? 'from-amber-500 via-yellow-400 to-amber-300 animate-pulse' : 'from-indigo-600 via-purple-500 to-amber-400'} relative shadow-md`}
        >
          {/* Shimmer effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
        </motion.div>
      </div>

      {/* Progress Labels Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mt-2.5 gap-1 sm:gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 shrink-0">
          <Sparkles size={13} className="text-amber-500 dark:text-amber-400 shrink-0" />
          {currentXP.toLocaleString()} XP Total
        </span>

        {isTopLeague ? (
          <span className="font-semibold text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
            <Trophy size={13} className="shrink-0" /> Accumulating Stars (+1 per 100 XP)
          </span>
        ) : (
          <span className="font-medium text-slate-700 dark:text-slate-300 sm:text-right">
            <span className="font-bold text-amber-600 dark:text-amber-400">{remainingXP.toLocaleString()} XP</span> needed for {nextLeague?.name || 'Next League'} ({clampedProgress}%)
          </span>
        )}
      </div>
    </div>
  );
};

export default XpProgressBar;
