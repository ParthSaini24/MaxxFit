import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, HelpCircle, ArrowUpRight, Flame, ShieldAlert, Award, Star } from 'lucide-react';
import LeagueBadge from './LeagueBadge';
import XpProgressBar from './XpProgressBar';
import BadgeShowcaseModal from './BadgeShowcaseModal';

export const LeagueHeroCard = ({
  status = {},
  progress = {},
  season = {},
  onOpenRoadmap,
  className = ''
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showShowcase, setShowShowcase] = useState(false);

  const currentXP = status.currentXP || 0;
  const currentLeague = status.currentLeague || 'Rookie I';
  const highestLeague = status.highestLeague || 'Rookie I';
  const stars = status.stars || 0;
  const formattedTitle = status.formattedTitle || 'Rookie I';
  const nextLeague = status.nextLeague;
  const remainingXP = status.remainingXP || 0;
  const progressPct = progress.progressPercentage || 0;
  const seasonYear = season.seasonYear || new Date().getFullYear();

  return (
    <div className={`relative bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-6 md:p-7 shadow-xl dark:shadow-2xl overflow-hidden backdrop-blur-xl ${className}`}>
      {/* Decorative ambient background glows */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Showcase Modal */}
      <BadgeShowcaseModal
        isOpen={showShowcase}
        onClose={() => setShowShowcase(false)}
        onComplete={() => {
          setShowShowcase(false);
          if (onOpenRoadmap) onOpenRoadmap();
        }}
        league={currentLeague}
        currentXP={currentXP}
        stars={stars}
      />

      {/* Top Bar: Header & Action Button */}
      <div className="flex items-center justify-between gap-4 mb-6 relative z-10">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
            <Trophy size={13} /> {seasonYear} Season Hub
          </span>
        </div>

        <button
          onClick={onOpenRoadmap}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer"
        >
          <span>League Roadmap</span>
          <ArrowUpRight size={14} className="text-amber-500 dark:text-amber-400" />
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
        {/* Left: Badge & Titles */}
        <div className="lg:col-span-5 flex flex-col items-center text-center gap-4 min-w-0 w-full">
          <LeagueBadge
            league={currentLeague}
            xp={currentXP}
            stars={stars}
            size="xl"
            animate={true}
            onClick={() => setShowShowcase(true)}
          />

          <div className="min-w-0 w-full">
            <span className="text-xs uppercase font-extrabold tracking-widest text-slate-500 dark:text-slate-400">Current Rank</span>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-0.5">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                {typeof currentLeague === 'object' ? currentLeague.name : (currentLeague || 'Rookie I')}
              </h2>
              {stars > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-500 dark:text-amber-400 text-xs sm:text-sm font-extrabold shadow-sm">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  x{stars}
                </span>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1 bg-slate-100 dark:bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
                <Award size={13} className="text-purple-500 dark:text-purple-400" />
                Season High: <strong className="text-slate-900 dark:text-white">{typeof highestLeague === 'object' ? highestLeague.name : highestLeague}</strong>
              </span>

              {/* XP Breakdown Tooltip Trigger */}
              <div className="relative">
                <button
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onClick={() => setShowTooltip(!showTooltip)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="XP Breakdown Details"
                >
                  <HelpCircle size={15} />
                </button>

                {/* Animated XP Tooltip Popup */}
                <AnimatePresence>
                  {showTooltip && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.95 }}
                      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 max-w-[calc(100vw-3rem)] p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 shadow-2xl z-50 backdrop-blur-xl"
                    >
                      <h5 className="font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                        <span>XP Progress Breakdown</span>
                        <span className="text-amber-600 dark:text-amber-400">{currentXP} XP</span>
                      </h5>
                      <div className="space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Current Tier:</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right truncate">{typeof currentLeague === 'object' ? currentLeague.name : currentLeague}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Next Milestone:</span>
                          <span className="font-semibold text-amber-600 dark:text-amber-400 text-right truncate">{nextLeague?.name || 'Max Level'}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">XP Remaining:</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right">{remainingXP} XP</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Tier Progress:</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-right">{progressPct}%</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Progress Bar & Milestone Info */}
        <div className="md:col-span-7 w-full">
          <XpProgressBar
            currentXP={currentXP}
            currentLeague={currentLeague}
            nextLeague={nextLeague}
            remainingXP={remainingXP}
            progressPercentage={progressPct}
          />
        </div>
      </div>
    </div>
  );
};

export default LeagueHeroCard;
