import React from 'react';

export const LeagueHeroSkeleton = () => (
  <div className="w-full h-56 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 animate-pulse p-6 flex flex-col justify-between shadow-sm">
    <div className="flex justify-between items-center">
      <div className="w-32 h-6 bg-slate-200 dark:bg-slate-800 rounded-full" />
      <div className="w-28 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    </div>
    <div className="flex items-center gap-5">
      <div className="w-20 h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl shrink-0" />
      <div className="space-y-2 flex-1">
        <div className="w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="w-48 h-8 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="w-36 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
    </div>
    <div className="w-full h-4 bg-slate-200 dark:bg-slate-800 rounded-full" />
  </div>
);

export const LeagueCardSkeleton = () => (
  <div className="w-full h-32 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 animate-pulse p-4 space-y-3 shadow-sm">
    <div className="w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
    <div className="w-full h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    <div className="w-3/4 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
  </div>
);

export const LeagueSkeleton = () => (
  <div className="space-y-6">
    <LeagueHeroSkeleton />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <LeagueCardSkeleton />
      <LeagueCardSkeleton />
    </div>
  </div>
);

export default LeagueSkeleton;
