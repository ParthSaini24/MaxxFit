import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Trophy, Lock, CheckCircle2, Flame, Sparkles, Target, Zap, Shield, EyeOff, Star, Eye } from 'lucide-react';
import AchievementUnlockModal from './AchievementUnlockModal';

const ACHIEVEMENTS_DATA = [
  // League Milestones
  { id: 'ach_rookie_3', category: 'League', title: 'Rookie III Rank', desc: 'Reach 201+ XP in MaxxFit Leagues', icon: Shield, minXP: 201, rarity: 'Common' },
  { id: 'ach_athlete_1', category: 'League', title: 'Athlete I Rank', desc: 'Reach 751+ XP in MaxxFit Leagues', icon: Award, minXP: 751, rarity: 'Common' },
  { id: 'ach_beast_2', category: 'League', title: 'Beast II Rank', desc: 'Reach 2,401+ XP in MaxxFit Leagues', icon: Flame, minXP: 2401, rarity: 'Rare' },
  { id: 'ach_titan_4', category: 'League', title: 'Titan IV Rank', desc: 'Reach 4,500+ XP in MaxxFit Leagues', icon: Trophy, minXP: 4500, rarity: 'Epic' },
  { id: 'ach_alpha', category: 'League', title: 'Alpha Rank', desc: 'Reach 5,000+ XP in MaxxFit Leagues', icon: Sparkles, minXP: 5000, rarity: 'Epic' },
  { id: 'ach_maxxfit_legend', category: 'League', title: 'MaxxFit Legend', desc: 'Reach 9,000+ XP and earn ⭐ stars', icon: Trophy, minXP: 9000, rarity: 'Legendary' },

  // Consistency
  { id: 'ach_streak_7', category: 'Consistency', title: 'Week Warrior', desc: 'Maintain a 7-day workout streak', icon: Flame, streakReq: 7, rarity: 'Common' },
  { id: 'ach_streak_30', category: 'Consistency', title: 'Streak Master', desc: 'Maintain a 30-day streak (+50 XP bonus)', icon: Flame, streakReq: 30, rarity: 'Rare' },
  { id: 'ach_days_100', category: 'Consistency', title: 'Centurion', desc: 'Log activity for 100 total days', icon: Target, daysReq: 100, rarity: 'Epic' },
  { id: 'ach_days_365', category: 'Consistency', title: 'Year of Greatness', desc: 'Log activity for 365 total days', icon: Star, daysReq: 365, rarity: 'Legendary' },

  // Workout & Fitness
  { id: 'ach_workout_1', category: 'Workout', title: 'First Steps', desc: 'Log your very first workout', icon: Zap, workoutReq: 1, rarity: 'Common' },
  { id: 'ach_workout_25', category: 'Workout', title: 'Iron Discipline', desc: 'Log 25 completed workouts', icon: Zap, workoutReq: 25, rarity: 'Rare' },
  { id: 'ach_workout_100', category: 'Workout', title: 'Gym Beast', desc: 'Log 100 completed workouts', icon: Trophy, workoutReq: 100, rarity: 'Epic' },

  // Nutrition
  { id: 'ach_water_master', category: 'Nutrition', title: 'Hydration Master', desc: 'Hit daily water goal 30 times', icon: CheckCircle2, waterReq: 30, rarity: 'Rare' },
  { id: 'ach_calorie_pro', category: 'Nutrition', title: 'Macro Master', desc: 'Log meals for 30 consecutive days', icon: Target, daysReq: 30, rarity: 'Rare' },

  // Hidden / Special Achievements
  { id: 'ach_night_owl', category: 'Hidden', title: 'Midnight Warrior', desc: 'Log a workout late at night', icon: EyeOff, hidden: true, workoutReq: 5, rarity: 'Epic' },
  { id: 'ach_perfect_day', category: 'Hidden', title: 'Perfectionist', desc: 'Hit 100% on workouts, water, and sleep in a single day', icon: Sparkles, hidden: true, minXP: 1000, rarity: 'Legendary' }
];

export const AchievementShowcase = ({
  stats = {},
  currentXP = 0,
  className = ''
}) => {
  const [activeTab, setActiveTab] = useState('All');
  const [selectedAchievement, setSelectedAchievement] = useState(null);

  const categories = ['All', 'League', 'Consistency', 'Workout', 'Nutrition', 'Hidden'];

  const isUnlocked = (ach) => {
    if (ach.minXP !== undefined) return currentXP >= ach.minXP;
    if (ach.streakReq !== undefined) return (stats.currentStreak || 0) >= ach.streakReq || (stats.longestStreak || 0) >= ach.streakReq;
    if (ach.daysReq !== undefined) return (stats.processedDays || 0) >= ach.daysReq;
    if (ach.workoutReq !== undefined) return (stats.totalWorkoutsCompleted || 0) >= ach.workoutReq;
    if (ach.waterReq !== undefined) return (stats.totalWaterGoalsCompleted || 0) >= ach.waterReq;
    return false;
  };

  const getProgressPercent = (ach) => {
    if (isUnlocked(ach)) return 100;
    if (ach.minXP !== undefined) return Math.min(100, Math.round((currentXP / ach.minXP) * 100));
    if (ach.streakReq !== undefined) return Math.min(100, Math.round(((stats.currentStreak || 0) / ach.streakReq) * 100));
    if (ach.daysReq !== undefined) return Math.min(100, Math.round(((stats.processedDays || 0) / ach.daysReq) * 100));
    if (ach.workoutReq !== undefined) return Math.min(100, Math.round(((stats.totalWorkoutsCompleted || 0) / ach.workoutReq) * 100));
    return 0;
  };

  const filtered = activeTab === 'All'
    ? ACHIEVEMENTS_DATA
    : ACHIEVEMENTS_DATA.filter(a => a.category === activeTab);

  const unlockedCount = ACHIEVEMENTS_DATA.filter(isUnlocked).length;

  const rarityBadgeStyles = {
    Common: 'bg-slate-800 text-slate-300 border-slate-700',
    Rare: 'bg-purple-950/80 text-purple-300 border-purple-800',
    Epic: 'bg-amber-950/80 text-amber-300 border-amber-800',
    Legendary: 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20 text-yellow-300 border-yellow-500/50'
  };

  return (
    <div className={`rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 backdrop-blur-xl shadow-xl ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs uppercase font-extrabold text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
            <Trophy size={14} /> Progression Milestones
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Achievement Showcase
          </h3>
        </div>

        <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold text-xs">
          Unlocked {unlockedCount} / {ACHIEVEMENTS_DATA.length}
        </div>
      </div>

      {/* Category Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === cat
                ? 'bg-amber-400 text-slate-950 shadow-md scale-105'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Achievements Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(ach => {
          const unlocked = isUnlocked(ach);
          const IconComponent = ach.icon;
          const progress = getProgressPercent(ach);

          return (
            <motion.div
              key={ach.id}
              whileHover={{ scale: 1.02 }}
              onClick={() => setSelectedAchievement({ ...ach, isUnlocked: unlocked, progress })}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer ${
                unlocked
                  ? 'bg-amber-500/5 dark:bg-gradient-to-br dark:from-amber-500/10 dark:via-slate-900 dark:to-purple-900/20 border-amber-500/40 shadow-md'
                  : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/60 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3.5 mb-3">
                <div className={`p-3 rounded-2xl border shrink-0 ${
                  unlocked
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-600 dark:text-amber-400 shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                }`}>
                  {ach.hidden && !unlocked ? <EyeOff size={22} /> : <IconComponent size={22} />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {ach.hidden && !unlocked ? 'Secret Achievement' : ach.title}
                    </h4>
                    {unlocked ? (
                      <CheckCircle2 size={15} className="text-emerald-500 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Lock size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-tight mb-2">
                    {ach.hidden && !unlocked ? 'Keep progressing to unlock this hidden milestone!' : ach.desc}
                  </p>

                  <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${rarityBadgeStyles[ach.rarity] || rarityBadgeStyles.Common}`}>
                    {ach.rarity}
                  </span>
                </div>
              </div>

              {/* Progress bar for locked achievements */}
              {!unlocked && !ach.hidden && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    <span>Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Unlock Modal Popup */}
      <AchievementUnlockModal
        isOpen={!!selectedAchievement}
        onClose={() => setSelectedAchievement(null)}
        achievement={selectedAchievement}
      />
    </div>
  );
};

export default AchievementShowcase;
