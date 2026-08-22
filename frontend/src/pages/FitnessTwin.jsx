import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Brain, Calendar, Flame, Target, Sparkles, TrendingUp,
  Activity, Award, AlertCircle, Info, ChevronRight, RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip
} from 'recharts';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import { useAuth } from '../context/AuthContext';

const FitnessTwin = () => {
  const { user } = useAuth();
  const weightUnit = user?.profile?.weightUnit || (user?.profile?.unitSystem === 'imperial' ? 'lbs' : 'kg');
  const [snapshot, setSnapshot] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [recalculating, setRecalculating] = useState(false);

  const fetchTwinData = async (forceRecalc = false) => {
    if (forceRecalc) setRecalculating(true);
    else setLoading(true);

    try {
      // Force recalculation by hitting latest endpoint
      const latestRes = await api.get('/fitness-twin/latest');
      if (latestRes.data.success) {
        setSnapshot(latestRes.data.snapshot);
      }

      const historyRes = await api.get('/fitness-twin/history');
      if (historyRes.data.success) {
        setHistory(historyRes.data.history);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load Fitness Twin snapshot details.');
    } finally {
      setLoading(false);
      setRecalculating(false);
    }
  };

  useEffect(() => {
    fetchTwinData();
  }, []);

  const formatChartData = () => {
    return history.map(item => ({
      date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      'Health Score': item.healthScore
    }));
  };

  // Ring gauge helpers
  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const score = snapshot?.healthScore || 0;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex justify-between items-center bg-navy-light/10 p-4 rounded-2xl border border-gold/5">
        <div>
          <h2 className="text-xl font-bold text-snow flex items-center gap-2">
            <Brain className="h-6 w-6 text-gold animate-pulse" />
            <span>AI Fitness Twin</span>
          </h2>
          <p className="text-xs text-snow-dim mt-0.5">Calculates mathematical trends and generates insights based on your logged metrics.</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => fetchTwinData(true)}
          disabled={recalculating}
          className="flex items-center gap-1.5 bg-navy-light/50 text-gold text-xs font-bold px-3 py-2 rounded-xl border border-gold/15 hover:border-gold/30 transition-all disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`} />
          <span>Sync Twin</span>
        </motion.button>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <BrandedLoader size="lg" />
        </div>
      ) : errorMsg ? (
        <div className="glass-panel p-6 rounded-2xl border border-red-500/20 text-center text-xs text-red-400">
          <AlertCircle className="h-6 w-6 mx-auto mb-2 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Plateau Warning Alert Banner */}
          {snapshot?.plateau && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-yellow-950/20 border border-yellow-500/30 text-yellow-400 p-4 rounded-2xl flex items-start gap-3"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-yellow-400 animate-bounce" />
              <div>
                <h4 className="text-xs font-bold">Plateau Alert Detected</h4>
                <p className="text-[10px] leading-relaxed text-yellow-300/85 mt-1">
                  Your body weight has stalled (variance &le; 0.5kg) over the past 2 weeks despite target calorie logging consistency. Consider adjusting daily activity split intensities or minor macronutrient shifting.
                </p>
              </div>
            </motion.div>
          )}

          {/* Hero Row: Projected Goal & Health Ring Gauge */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Health Score Circular Progress Ring Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col items-center justify-center text-center space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block">Weekly Health Index</span>

              <div className="relative h-36 w-36 flex items-center justify-center">
                {/* Ambient Syncing Glow Halo Ring */}
                <motion.div
                  className="absolute w-28 h-28 border border-gold/25 rounded-full"
                  animate={{
                    scale: [1, 1.16, 1],
                    opacity: [0.3, 0.75, 0.3]
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 3,
                    ease: "easeInOut"
                  }}
                />
                <svg className="absolute w-full h-full transform -rotate-90">
                  {/* Background Track Circle */}
                  <circle
                    className="text-navy-light"
                    strokeWidth={strokeWidth}
                    stroke="currentColor"
                    fill="transparent"
                    r={radius}
                    cx="72"
                    cy="72"
                  />
                  {/* Active Progress Circle */}
                  <motion.circle
                    className="text-gold"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r={radius}
                    cx="72"
                    cy="72"
                  />
                </svg>
                <div className="flex flex-col items-center">
                  <span className="text-3xl font-black text-snow">{score}</span>
                  <span className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Score</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full pt-2 text-[10px] border-t border-gold/5 text-snow-dim">
                <div className="text-center">
                  <span className="block font-bold text-snow">{snapshot?.metrics?.calorieAdherence}%</span>
                  <span>Calories compliant</span>
                </div>
                <div className="text-center">
                  <span className="block font-bold text-snow">{snapshot?.metrics?.workoutAdherence}%</span>
                  <span>Workouts met</span>
                </div>
              </div>
            </div>

            {/* Target Weight Projected Date Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between space-y-6">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block">Projected Goal Date</span>
                <h3 className={`text-2xl font-black ${snapshot?.projectedGoalDate?.includes('not') || snapshot?.projectedGoalDate?.includes('Trajectory')
                    ? 'text-snow-dim text-lg pt-2'
                    : 'text-gold'
                  }`}>
                  {snapshot?.projectedGoalDate || "Not enough data yet"}
                </h3>
              </div>

              <div className="space-y-3 pt-2 border-t border-gold/5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-snow-dim">Current weight trend:</span>
                  <span className="font-bold text-snow">
                    {(() => {
                      const rate = snapshot?.metrics?.weightChangeRate || 0;
                      const isImp = weightUnit === 'lbs';
                      const displayRate = isImp ? (rate * 2.20462) : rate;
                      const sign = displayRate > 0 ? '+' : '';
                      return `${sign}${displayRate.toFixed(2)} ${weightUnit} / week`;
                    })()}
                  </span>
                </div>
                <div className="p-3 bg-navy-light/20 rounded-xl border border-gold/5 flex gap-2.5 text-[10px] text-snow-dim leading-relaxed">
                  <Info className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span>
                    Projections are calculated dynamically using linear regression over logged weight measurements. Logging 2+ weeks of logs activates projections.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Gemini Narrative Analysis Layer */}
          <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-snow-dim flex items-center gap-1.5 border-b border-gold/5 pb-2">
              <Sparkles className="h-4 w-4 text-gold animate-pulse" />
              <span>Gemini Twin Diagnostics</span>
            </h3>

            <p className="text-xs leading-relaxed text-snow mt-1 font-medium bg-navy-light/10 p-4 rounded-xl border border-gold/5">
              {snapshot?.geminiNarrative}
            </p>
          </div>

          {/* Historical Health Score Chart */}
          <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-snow-dim block">Health Score Trajectory</h3>
              <p className="text-[10px] text-snow-dim">Weekly snapshot history showing score progression.</p>
            </div>

            <div className="h-64 pt-2">
              {history.length < 2 ? (
                <div className="flex h-full items-center justify-center text-xs text-snow-dim italic">
                  Not enough historical twin snapshots to render graph. Use "Sync Twin" over multiple days.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formatChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--color-accent), 0.1)" />
                    <XAxis
                      dataKey="date"
                      stroke="rgb(var(--color-snow-dim))"
                      fontSize={10}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="rgb(var(--color-snow-dim))"
                      fontSize={10}
                      domain={[0, 100]}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgb(var(--color-navy-card))',
                        borderColor: 'var(--border-color)',
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: 'rgb(var(--color-snow))'
                      }}
                      labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Health Score"
                      stroke="rgb(var(--color-accent))"
                      strokeWidth={2.5}
                      dot={{ fill: 'rgb(var(--color-accent))', strokeWidth: 1 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FitnessTwin;
