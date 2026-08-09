import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart
} from 'recharts';
import {
  Calendar, Flame, Droplet, Moon, Dumbbell, TrendingUp, TrendingDown,
  Award, AlertCircle, Info, PieChart, Activity, Trophy, Sparkles
} from 'lucide-react';
import api from '../services/api';
import leagueService from '../services/leagueService';
import LeagueBadge from '../components/league/LeagueBadge';
import BrandedLoader from '../components/BrandedLoader';

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    dailyLogs: [],
    sleepLogs: [],
    waterLogs: [],
    workoutLogs: [],
    progressLogs: [],
    workoutStreak: 0
  });
  const [dateRange, setDateRange] = useState(30); // 7, 30, 90 days

  // League & XP Stats State
  const [leagueStats, setLeagueStats] = useState(null);
  const [dailySummaries, setDailySummaries] = useState([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [res, statsRes, summariesRes] = await Promise.all([
          api.get(`/analytics?days=90`),
          leagueService.getStats(),
          leagueService.getDailySummaries({ limit: 30 })
        ]);

        if (res.data.success) {
          setData(res.data);
        }
        if (statsRes.data.success) {
          setLeagueStats(statsRes.data);
        }
        if (summariesRes.data.success) {
          setDailySummaries(summariesRes.data.summaries || []);
        }
      } catch (err) {
        console.error('Failed to load analytics data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  // Helper to format date label
  const formatDateLabel = (dateStr) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Helper to get local date string YYYY-MM-DD
  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  // Filter logs based on dateRange
  const getFilteredLogs = () => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - dateRange);
    const cutoffStr = getLocalDateString(cutoffDate);

    const filteredDaily = data.dailyLogs.filter(log => log.date >= cutoffStr);
    const filteredSleep = data.sleepLogs.filter(log => log.date >= cutoffStr);
    const filteredWater = data.waterLogs.filter(log => log.date >= cutoffStr);

    const filteredWorkout = data.workoutLogs.filter(log => {
      const d = new Date(log.date);
      return d >= cutoffDate;
    });

    const filteredProgress = data.progressLogs.filter(log => {
      const d = new Date(log.date);
      return d >= cutoffDate;
    });

    return {
      dailyLogs: filteredDaily,
      sleepLogs: filteredSleep,
      waterLogs: filteredWater,
      workoutLogs: filteredWorkout,
      progressLogs: filteredProgress
    };
  };

  const logs = getFilteredLogs();

  // Streaks & Compliance calculations
  const calculateStats = () => {
    // Generate dates in the filter range
    const datesList = [];
    const today = new Date();
    for (let i = dateRange - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      datesList.push(getLocalDateString(d));
    }

    // 1. Water Streak & compliance (goal = 3000 ml default)
    const waterByDate = {};
    logs.waterLogs.forEach(w => {
      waterByDate[w.date] = (waterByDate[w.date] || 0) + w.amount;
    });

    // 2. Sleep Streak & compliance (goal = 8 hrs default)
    const sleepByDate = {};
    logs.sleepLogs.forEach(s => {
      sleepByDate[s.date] = (sleepByDate[s.date] || 0) + s.hoursSlept;
    });

    // 3. Workouts by Date
    const workoutsByDate = {};
    logs.workoutLogs.forEach(w => {
      const dateStr = getLocalDateString(new Date(w.date));
      workoutsByDate[dateStr] = (workoutsByDate[dateStr] || 0) + 1;
    });

    // Calculate streaks going back from today
    let waterStreak = 0;
    let sleepStreak = 0;
    let workoutStreak = data.workoutStreak || 0;

    // Water streak
    let checkDate = new Date();
    while (true) {
      const dateStr = getLocalDateString(checkDate);
      if ((waterByDate[dateStr] || 0) >= 3000) {
        waterStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        // Allow streak to continue if checking today and today's limit is not met yet
        if (dateStr === getLocalDateString(new Date())) {
          checkDate.setDate(checkDate.getDate() - 1);
          continue;
        }
        break;
      }
    }

    // Sleep streak
    checkDate = new Date();
    while (true) {
      const dateStr = getLocalDateString(checkDate);
      if ((sleepByDate[dateStr] || 0) >= 8) {
        sleepStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        if (dateStr === getLocalDateString(new Date())) {
          checkDate.setDate(checkDate.getDate() - 1);
          continue;
        }
        break;
      }
    }

    // Overall compliance (percentage of days with goals met)
    let compliantDays = 0;
    let totalMetricsChecked = 0;

    datesList.forEach(d => {
      // Don't count today for compliance calculations to avoid penalizing partial days
      if (d === getLocalDateString(new Date())) return;

      const waterMet = (waterByDate[d] || 0) >= 3000;
      const sleepMet = (sleepByDate[d] || 0) >= 8;

      compliantDays += (waterMet ? 1 : 0) + (sleepMet ? 1 : 0);
      totalMetricsChecked += 2;
    });

    const compliancePercent = totalMetricsChecked > 0
      ? Math.round((compliantDays / totalMetricsChecked) * 100)
      : 0;

    // Best/worst compliance week
    // Group compliant days into 7-day chunks (weeks)
    const weeks = [];
    for (let i = 0; i < datesList.length; i += 7) {
      const weekDates = datesList.slice(i, i + 7);
      let weekComplianceSum = 0;
      let checkCount = 0;

      weekDates.forEach(d => {
        if (d === getLocalDateString(new Date())) return;
        const waterMet = (waterByDate[d] || 0) >= 3000;
        const sleepMet = (sleepByDate[d] || 0) >= 8;
        weekComplianceSum += (waterMet ? 1 : 0) + (sleepMet ? 1 : 0);
        checkCount += 2;
      });

      if (checkCount > 0) {
        weeks.push({
          label: `Week ${Math.floor(i / 7) + 1}`,
          percent: Math.round((weekComplianceSum / checkCount) * 100)
        });
      }
    }

    const sortedWeeks = [...weeks].sort((a, b) => b.percent - a.percent);
    const bestWeek = sortedWeeks.length > 0 ? `${sortedWeeks[0].label} (${sortedWeeks[0].percent}%)` : 'N/A';
    const worstWeek = sortedWeeks.length > 0 ? `${sortedWeeks[sortedWeeks.length - 1].label} (${sortedWeeks[sortedWeeks.length - 1].percent}%)` : 'N/A';

    return {
      waterStreak,
      sleepStreak,
      workoutStreak,
      compliancePercent,
      bestWeek,
      worstWeek
    };
  };

  const stats = calculateStats();

  // CHART 1: Weight vs Calories Intake
  const getWeightVsCaloriesData = () => {
    const dates = {};

    // Sort logs to fill forward weights
    const sortedProgress = [...logs.progressLogs].sort((a, b) => new Date(a.date) - new Date(b.date));
    let lastWeight = null;

    // Create map of date -> weight
    sortedProgress.forEach(p => {
      const dateStr = getLocalDateString(new Date(p.date));
      dates[dateStr] = { weight: p.weight };
      lastWeight = p.weight;
    });

    // Populate calorie counts
    logs.dailyLogs.forEach(l => {
      if (!dates[l.date]) dates[l.date] = {};
      dates[l.date].calories = l.totals?.calories || 0;
    });

    // Generate timeline
    const dataList = Object.keys(dates).sort().map(d => {
      if (dates[d].weight) {
        lastWeight = dates[d].weight;
      }
      return {
        date: formatDateLabel(d),
        weight: dates[d].weight || lastWeight, // Fill forward last weight if missing
        calories: dates[d].calories || 0
      };
    });

    return dataList;
  };

  // CHART 2: Workout Completion vs Weight Trend
  const getWorkoutVsWeightData = () => {
    // Group workouts into weeks for clearer weekly correlation
    const weeksMap = {};
    const today = new Date();

    // Build 7-day intervals
    for (let i = 0; i < dateRange; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = getLocalDateString(d);
      const weekIndex = Math.floor(i / 7);

      if (!weeksMap[weekIndex]) {
        weeksMap[weekIndex] = {
          label: `Wk -${weekIndex}`,
          workouts: 0,
          weightSum: 0,
          weightCount: 0
        };
      }

      // Check workouts
      const workoutCount = logs.workoutLogs.filter(w => getLocalDateString(new Date(w.date)) === dateStr).length;
      weeksMap[weekIndex].workouts += workoutCount;

      // Check weight
      const progressEntry = logs.progressLogs.find(p => getLocalDateString(new Date(p.date)) === dateStr);
      if (progressEntry) {
        weeksMap[weekIndex].weightSum += progressEntry.weight;
        weeksMap[weekIndex].weightCount += 1;
      }
    }

    // Convert map to list and sort chronologically (reverse of index)
    let lastWeight = null;
    const weeklyData = Object.keys(weeksMap).sort((a, b) => b - a).map(index => {
      const item = weeksMap[index];
      const avgWeight = item.weightCount > 0 ? Math.round((item.weightSum / item.weightCount) * 10) / 10 : null;
      if (avgWeight) lastWeight = avgWeight;

      return {
        name: item.label === 'Wk -0' ? 'Current' : item.label,
        Workouts: item.workouts,
        Weight: avgWeight || lastWeight
      };
    });

    return weeklyData.filter(d => d.Weight !== null);
  };

  // CHART 3: Sleep Hours vs Workout Compliance
  const getSleepVsWorkoutData = () => {
    // Group by days
    const sleepMap = {};
    logs.sleepLogs.forEach(s => {
      sleepMap[s.date] = (sleepMap[s.date] || 0) + s.hoursSlept;
    });

    const workoutMap = {};
    logs.workoutLogs.forEach(w => {
      const dStr = getLocalDateString(new Date(w.date));
      workoutMap[dStr] = (workoutMap[dStr] || 0) + 1;
    });

    // Create unique list of dates in range
    const dates = Array.from(new Set([...Object.keys(sleepMap), ...Object.keys(workoutMap)])).sort();

    return dates.map(d => ({
      date: formatDateLabel(d),
      Sleep: sleepMap[d] || 0,
      Workout: (workoutMap[d] || 0) > 0 ? 1 : 0 // 1 if workout completed, 0 otherwise
    }));
  };

  // CHART 4: Macro Adherence Over Time
  const getMacroAdherenceData = () => {
    return logs.dailyLogs.map(l => ({
      date: formatDateLabel(l.date),
      'Protein Actual': l.totals?.protein || 0,
      'Protein Target': l.goals?.protein || 0,
      'Carbs Actual': l.totals?.carbs || 0,
      'Carbs Target': l.goals?.carbs || 0,
      'Fat Actual': l.totals?.fat || 0,
      'Fat Target': l.goals?.fat || 0,
      'Fiber Actual': l.totals?.fiber || 0,
      'Fiber Target': l.goals?.fiber || 0
    }));
  };

  const getXpTrendData = () => {
    if (!dailySummaries || dailySummaries.length === 0) return [];
    return [...dailySummaries]
      .reverse()
      .map(summary => ({
        date: formatDateLabel(summary.date),
        'Earned XP': summary.totalEarnedXP || 0,
        'Deducted XP': summary.totalDeductedXP || 0,
        'Net XP': summary.netXPChange || 0
      }));
  };

  const chartWeightCalories = getWeightVsCaloriesData();
  const chartWorkoutWeight = getWorkoutVsWeightData();
  const chartSleepWorkout = getSleepVsWorkoutData();
  const chartMacroAdherence = getMacroAdherenceData();
  const chartXpTrend = getXpTrendData();

  const totalDataEntries = logs.dailyLogs.length + logs.sleepLogs.length + logs.workoutLogs.length + logs.progressLogs.length;

  return (
    <div className="space-y-6">
      {/* Date Range Selector Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-navy-light/10 p-4 rounded-2xl border border-gold/5">
        <div>
          <h2 className="text-xl font-bold text-snow">Advanced Analytics</h2>
          <p className="text-xs text-snow-dim">Review cross-feature correlations and fitness progression trends.</p>
        </div>
        <div className="flex bg-navy border border-gold/10 p-1 rounded-xl shrink-0 w-full sm:w-auto justify-between sm:justify-start">
          {[
            { label: '7 Days', val: 7 },
            { label: '30 Days', val: 30 },
            { label: '90 Days', val: 90 }
          ].map(opt => (
            <button
              key={opt.val}
              onClick={() => setDateRange(opt.val)}
              className={`flex-1 sm:flex-initial text-center px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${dateRange === opt.val
                ? 'bg-gold text-navy shadow-lg font-black'
                : 'text-snow-dim hover:text-snow'
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* League Progression Analytics Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Trophy size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">League Progression Analytics</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">XP velocity, earnings vs deductions, and rank milestones</p>
            </div>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-sm overflow-hidden min-w-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold block truncate">Total Season XP</span>
            <h4 className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 mt-1 truncate">{leagueStats?.seasonXP || 0} XP</h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">Peak: {leagueStats?.highestXP || 0} XP</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-sm overflow-hidden min-w-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold block truncate">Total Rewards</span>
            <h4 className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 truncate">+{leagueStats?.totalXPEarned || 0} XP</h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">{leagueStats?.totalRewards || 0} award events</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-sm overflow-hidden min-w-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold block truncate">Total Deductions</span>
            <h4 className="text-lg sm:text-xl font-black text-red-600 dark:text-red-400 mt-1 truncate">-{leagueStats?.totalXPLost || 0} XP</h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">{leagueStats?.totalDeductions || 0} deduction events</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-sm overflow-hidden min-w-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold block truncate">Avg Daily XP</span>
            <h4 className="text-lg sm:text-xl font-black text-purple-600 dark:text-purple-400 mt-1 truncate">{leagueStats?.averageDailyXP || 0} XP/day</h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">{leagueStats?.leaguePromotions || 0} promotions</span>
          </div>
        </div>

        {/* Daily XP Trend Chart (Recharts) */}
        {chartXpTrend.length > 0 && (
          <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-md dark:shadow-xl space-y-4 overflow-hidden min-w-0">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500 dark:text-amber-400" />
                <span>Daily XP Earnings & Net Velocity</span>
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">Last 30 Midnight Cycles</span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartXpTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="earnedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="netGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#FBBF24" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="Earned XP" stroke="#10B981" fillOpacity={1} fill="url(#earnedGradient)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Net XP" stroke="#FBBF24" fillOpacity={1} fill="url(#netGradient)" strokeWidth={2} />
                  <Line type="monotone" dataKey="Deducted XP" stroke="#EF4444" strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </motion.div>

      {loading ? (
        <div className="flex h-96 items-center justify-center">
          <BrandedLoader size="lg" />
        </div>
      ) : totalDataEntries < 5 ? (
        /* Empty state logic */
        <div className="glass-panel p-10 rounded-3xl border border-gold/15 text-center flex flex-col items-center justify-center min-h-[380px]">
          <AlertCircle className="h-12 w-12 text-gold opacity-45 mb-4" />
          <h3 className="text-lg font-bold text-snow mb-2">Insufficient History Logged</h3>
          <p className="text-xs text-snow-dim max-w-md mb-6">
            We require historical entries across calorie tracker, workouts, sleep tracker, and progress weights for at least 3-5 days to unlock advanced analytics.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <span className="text-[10px] text-gold font-bold px-3 py-1.5 rounded-lg bg-gold/10 border border-gold/10">
              Log calories, sleep, and weights to see analytics!
            </span>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 15 }}
          className="space-y-6"
        >
          {/* Summary Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Workout Streak', value: `${stats.workoutStreak} Days`, icon: Dumbbell, desc: 'Consecutive log days' },
              { label: 'Water Streak', value: `${stats.waterStreak} Days`, icon: Droplet, desc: 'Met daily 3000ml goal' },
              { label: 'Sleep Compliance', value: `${stats.sleepStreak} Days`, icon: Moon, desc: 'Met daily 8hr goal' },
              { label: 'Overall Compliance', value: `${stats.compliancePercent}%`, icon: Award, desc: `Best: ${stats.bestWeek}` }
            ].map((stat, i) => (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={stat.label}
                className="glass-panel p-4 rounded-2xl border border-gold/15 flex items-start gap-3 relative overflow-hidden"
              >
                <div className="p-2 bg-gold/10 border border-gold/15 rounded-xl text-gold shrink-0">
                  <stat.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-snow-dim block">{stat.label}</span>
                  <span className="text-lg font-black text-snow block mt-0.5">{stat.value}</span>
                  <span className="text-[9px] text-snow-dim block mt-0.5 truncate">{stat.desc}</span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Grid of correlation charts */}
          {/* Grid of correlation charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0">

            {/* Chart 1: Weight vs Calories */}
            <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/15 flex flex-col overflow-hidden min-w-0">
              <div className="flex items-center gap-2 border-b border-gold/5 pb-2 mb-4">
                <TrendingUp className="h-4 w-4 text-gold" />
                <span className="text-xs font-bold uppercase tracking-wider text-snow-dim truncate">Weight vs. Calorie Intake</span>
              </div>
              {chartWeightCalories.length < 2 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-xs text-snow-dim">
                  <Info className="h-5 w-5 text-gold opacity-50 mb-2" />
                  Log both weight logs and calories to see this chart.
                </div>
              ) : (
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartWeightCalories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(191, 161, 129, 0.05)" />
                      <XAxis dataKey="date" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} />
                      <YAxis yAxisId="left" domain={['dataMin - 2', 'dataMax + 2']} stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <YAxis yAxisId="right" orientation="right" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Calories (kcal)', angle: 90, position: 'insideRight', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgb(var(--color-navy-card))',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: 'rgb(var(--color-snow))'
                        }}
                        labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                      <Area yAxisId="left" type="monotone" dataKey="weight" name="Weight (kg)" stroke="rgb(var(--color-accent))" fill="rgba(var(--color-accent), 0.05)" strokeWidth={2} />
                      <Line yAxisId="right" type="monotone" dataKey="calories" name="Intake (kcal)" stroke="#10b981" strokeWidth={2} dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Chart 2: Workouts vs Weight */}
            <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/15 flex flex-col overflow-hidden min-w-0">
              <div className="flex items-center gap-2 border-b border-gold/5 pb-2 mb-4">
                <Dumbbell className="h-4 w-4 text-gold" />
                <span className="text-xs font-bold uppercase tracking-wider text-snow-dim truncate">Weekly Workouts Completed vs. Weight Trend</span>
              </div>
              {chartWorkoutWeight.length < 2 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-xs text-snow-dim">
                  <Info className="h-5 w-5 text-gold opacity-50 mb-2" />
                  Log workouts and weight logs to see weekly correlation.
                </div>
              ) : (
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartWorkoutWeight}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(191, 161, 129, 0.05)" />
                      <XAxis dataKey="name" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} />
                      <YAxis yAxisId="left" orientation="left" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Workouts Completed', angle: -90, position: 'insideLeft', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <YAxis yAxisId="right" orientation="right" domain={['dataMin - 1', 'dataMax + 1']} stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Avg Weight (kg)', angle: 90, position: 'insideRight', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgb(var(--color-navy-card))',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: 'rgb(var(--color-snow))'
                        }}
                        labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                      <Bar yAxisId="left" dataKey="Workouts" name="Completed Workouts" fill="rgb(var(--color-accent))" opacity={0.65} radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="monotone" dataKey="Weight" name="Weight (kg)" stroke="#60A5FA" strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Chart 3: Sleep Hours vs Workout Completion */}
            <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/15 flex flex-col overflow-hidden min-w-0">
              <div className="flex items-center gap-2 border-b border-gold/5 pb-2 mb-4">
                <Moon className="h-4 w-4 text-gold" />
                <span className="text-xs font-bold uppercase tracking-wider text-snow-dim truncate">Sleep Hours vs. Workout Activity</span>
              </div>
              {chartSleepWorkout.length < 2 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-xs text-snow-dim">
                  <Info className="h-5 w-5 text-gold opacity-50 mb-2" />
                  Log sleep hours and workouts to see details.
                </div>
              ) : (
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartSleepWorkout}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(191, 161, 129, 0.05)" />
                      <XAxis dataKey="date" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} />
                      <YAxis yAxisId="left" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Sleep Duration (hrs)', angle: -90, position: 'insideLeft', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 1]} tickCount={2} stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Workout (Yes/No)', angle: 90, position: 'insideRight', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgb(var(--color-navy-card))',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: 'rgb(var(--color-snow))'
                        }}
                        labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                      <Bar yAxisId="left" dataKey="Sleep" name="Sleep Duration (hrs)" fill="#8b5cf6" opacity={0.6} radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="step" dataKey="Workout" name="Workout Done" stroke="#10b981" strokeWidth={2} dot={true} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Chart 4: Macro Adherence */}
            <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/15 flex flex-col overflow-hidden min-w-0">
              <div className="flex items-center gap-2 border-b border-gold/5 pb-2 mb-4">
                <PieChart className="h-4 w-4 text-gold" />
                <span className="text-xs font-bold uppercase tracking-wider text-snow-dim truncate">Macros Intake vs. Daily Goals</span>
              </div>
              {chartMacroAdherence.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-xs text-snow-dim">
                  <Info className="h-5 w-5 text-gold opacity-50 mb-2" />
                  Log daily meals inside the Calorie Counter to view macro targets adherence.
                </div>
              ) : (
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartMacroAdherence}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(191, 161, 129, 0.05)" />
                      <XAxis dataKey="date" stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} />
                      <YAxis stroke="rgba(var(--color-snow-dim), 0.4)" tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 9 }} label={{ value: 'Macronutrients (g)', angle: -90, position: 'insideLeft', fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgb(var(--color-navy-card))',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: 'rgb(var(--color-snow))'
                        }}
                        labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '9px' }} />
                      <Area type="monotone" dataKey="Protein Actual" name="Protein (g)" stroke="rgb(var(--color-accent))" fill="rgba(var(--color-accent), 0.05)" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="Protein Target" name="Protein Target" stroke="rgb(var(--color-accent))" strokeDasharray="5 5" strokeWidth={1} dot={false} />
                      <Area type="monotone" dataKey="Carbs Actual" name="Carbs (g)" stroke="#60A5FA" fill="rgba(96, 165, 250, 0.05)" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="Carbs Target" name="Carbs Target" stroke="#60A5FA" strokeDasharray="5 5" strokeWidth={1} dot={false} />
                      <Area type="monotone" dataKey="Fat Actual" name="Fat (g)" stroke="#14B8A6" fill="rgba(20, 184, 166, 0.05)" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="Fat Target" name="Fat Target" stroke="#14B8A6" strokeDasharray="5 5" strokeWidth={1} dot={false} />
                      <Area type="monotone" dataKey="Fiber Actual" name="Fiber (g)" stroke="#A78BFA" fill="rgba(167, 139, 250, 0.05)" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="Fiber Target" name="Fiber Target" stroke="#A78BFA" strokeDasharray="5 5" strokeWidth={1} dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Personal Best Records Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-4 sm:p-6 rounded-3xl space-y-4 mt-6 overflow-hidden min-w-0 md:col-span-2"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-500 dark:text-amber-400 border border-amber-500/30">
                  <Trophy size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-snow">Personal Best Records</h3>
                  <p className="text-xs text-snow-dim">All-time fitness, hydration, streak, and XP milestones</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 rounded-2xl bg-navy-light/40 border border-gold/15 overflow-hidden min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-snow-dim block truncate">Longest Streak</span>
                  <h4 className="text-lg sm:text-xl font-black text-amber-500 dark:text-amber-400 mt-1 truncate">{data.workoutStreak || leagueStats?.highestStreak || 0} Days</h4>
                  <span className="text-[10px] text-snow-dim block truncate">Unstoppable consistency</span>
                </div>

                <div className="p-3 sm:p-4 rounded-2xl bg-navy-light/40 border border-gold/15 overflow-hidden min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-snow-dim block truncate">Highest XP Earned</span>
                  <h4 className="text-lg sm:text-xl font-black text-emerald-500 dark:text-emerald-400 mt-1 truncate">{leagueStats?.highestXP || 0} XP</h4>
                  <span className="text-[10px] text-snow-dim block truncate">Peak season record</span>
                </div>

                <div className="p-3 sm:p-4 rounded-2xl bg-navy-light/40 border border-gold/15 overflow-hidden min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-snow-dim block truncate">Max Single-Day Water</span>
                  <h4 className="text-lg sm:text-xl font-black text-sky-500 dark:text-sky-400 mt-1 truncate">
                    {Math.max(...(data.waterLogs?.map(l => l.amount) || [0]), 3000)} ml
                  </h4>
                  <span className="text-[10px] text-snow-dim block truncate">Peak hydration record</span>
                </div>

                <div className="p-3 sm:p-4 rounded-2xl bg-navy-light/40 border border-gold/15 overflow-hidden min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-snow-dim block truncate">Max Sleep Logged</span>
                  <h4 className="text-lg sm:text-xl font-black text-purple-500 dark:text-purple-400 mt-1 truncate">
                    {Math.max(...(data.sleepLogs?.map(l => l.hoursSlept) || [0]), 8)} Hours
                  </h4>
                  <span className="text-[10px] text-snow-dim block truncate">Optimal recovery record</span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Analytics;
