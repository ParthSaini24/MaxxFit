import React from 'react';
import { motion } from 'framer-motion';
import { Award, TrendingUp, TrendingDown, Calendar, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import LeagueBadge from './LeagueBadge';

export const LeagueTimeline = ({
  type = 'transactions', // 'transactions' | 'promotions'
  items = [],
  className = ''
}) => {
  if (!items || items.length === 0) {
    return (
      <div className={`p-8 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-center ${className}`}>
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400 dark:text-slate-500">
          {type === 'promotions' ? <Award size={24} /> : <Sparkles size={24} />}
        </div>
        <h5 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          {type === 'promotions' ? 'No Promotions Yet' : 'No Recent XP Activity'}
        </h5>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          Start logging your daily workouts, nutrition, water, and sleep to begin earning XP and ranking up!
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((item, idx) => {
        if (type === 'promotions') {
          const isPromotion = item.type === 'promotion';
          return (
            <motion.div
              key={item._id || idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`flex items-center justify-between p-3.5 rounded-2xl border ${isPromotion ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-500/30' : 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-500/30'} backdrop-blur-md`}
            >
              <div className="flex items-center gap-3">
                <LeagueBadge league={item.newLeague || item.newLeagueId} size="sm" showStars={false} />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold uppercase tracking-wider ${isPromotion ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {isPromotion ? 'Promotion' : 'Demotion'}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">• {item.date}</span>
                  </div>
                  <h5 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {isPromotion ? `Advanced to ${item.newLeague?.name || item.newLeagueId}` : `Dropped to ${item.newLeague?.name || item.newLeagueId}`}
                  </h5>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">At Milestone</span>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{item.xpAtEvent} XP</span>
              </div>
            </motion.div>
          );
        }

        // Transactions Feed
        const isPositive = item.xpChange > 0;
        return (
          <motion.div
            key={item._id || idx}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isPositive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'}`}>
                {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              </div>
              <div>
                <h5 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-200">{item.description || item.type}</h5>
                <span className="text-[11px] text-slate-500 dark:text-slate-500 flex items-center gap-1">
                  <Calendar size={11} /> {item.date}
                </span>
              </div>
            </div>

            <span className={`text-xs sm:text-sm font-extrabold ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {isPositive ? `+${item.xpChange}` : item.xpChange} XP
            </span>
          </motion.div>
        );
      })}
    </div>
  );
};

export default LeagueTimeline;
