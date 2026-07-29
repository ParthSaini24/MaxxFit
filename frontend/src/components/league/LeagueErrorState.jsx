import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export const LeagueErrorState = ({
  message = 'Failed to load League & XP data.',
  onRetry,
  className = ''
}) => {
  return (
    <div className={`p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900/80 border border-red-200 dark:border-red-500/30 text-center backdrop-blur-xl shadow-xl ${className}`}>
      <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center mx-auto mb-3">
        <AlertTriangle size={24} />
      </div>
      <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">League Progression Unavailable</h4>
      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-5">{message}</p>

      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-sm"
        >
          <RefreshCw size={14} className="text-amber-500 dark:text-amber-400" />
          <span>Retry Connection</span>
        </button>
      )}
    </div>
  );
};

export default LeagueErrorState;
