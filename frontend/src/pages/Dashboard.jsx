import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import {
  Flame,
  Dumbbell,
  TrendingUp,
  Activity,
  Sparkles,
  User,
  ArrowRight,
  Plus
} from 'lucide-react';
import api from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [progressLogs, setProgressLogs] = useState([]);

  useEffect(() => {
    const fetchWorkoutPlan = async () => {
      try {
        const res = await api.get('/workout-plan');
        if (res.data.success) {
          setWorkoutPlan(res.data.workoutPlan);
        }
      } catch (err) {
        console.error('Failed to load workout plan on dashboard:', err);
      }
    };

    const fetchProgressLogs = async () => {
      try {
        const res = await api.get('/progress');
        if (res.data.success) {
          setProgressLogs(res.data.logs);
        }
      } catch (err) {
        console.error('Failed to load progress logs on dashboard:', err);
      }
    };

    fetchWorkoutPlan();
    fetchProgressLogs();
  }, []);

  const metrics = user?.metrics || {};
  const targets = metrics.targets || {};
  const profile = user?.profile || {};

  const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const todayName = daysOfWeek[new Date().getDay()];
  const todayWorkout = workoutPlan?.weekSplit?.[todayName];
  const hasWorkout = todayWorkout && todayWorkout.type !== 'Rest' && todayWorkout.exercises?.length > 0;

  const latestLog = progressLogs.length > 0 ? progressLogs[progressLogs.length - 1] : null;
  const currentWeight = latestLog ? latestLog.weight : (profile.weight || '---');

  let weightChangeText = '';
  let weightChangeColor = 'text-snow-dim';
  let hasChange = false;

  if (progressLogs.length >= 2) {
    hasChange = true;
    const prevLog = progressLogs[progressLogs.length - 2];
    const diff = latestLog.weight - prevLog.weight;
    const diffStr = diff > 0 ? `+${diff.toFixed(1)}` : `${diff.toFixed(1)}`;

    let isGood = false;
    if (profile.fitnessGoal === 'fat_loss') {
      isGood = diff < 0;
    } else if (profile.fitnessGoal === 'muscle_gain') {
      isGood = diff > 0;
    } else {
      isGood = diff <= 0;
    }

    weightChangeText = `${diffStr} kg since last entry`;
    weightChangeColor = isGood ? 'text-emerald-400' : 'text-rose-400';
  }

  // Framer Motion variants for premium transition animations
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.92, y: 25 },
    show: { 
      opacity: 1, 
      scale: 1, 
      y: 0, 
      transition: { 
        type: "spring", 
        stiffness: 140, 
        damping: 15 
      } 
    }
  };

  return (
    <div className="space-y-8">
      {/* Dashboard Greeting Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Welcome Back, <span className="text-gold">{profile.name || 'Athlete'}</span>!
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Here is your fitness overview for today. Keep pushing toward your goals!
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/calculator')}
            className="flex items-center gap-2 bg-gold hover:bg-gold-hover text-navy text-sm font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-gold/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Track Calories</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Main Grid Section */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {/* Card 1: Calorie Target Card */}
        <motion.div
          variants={itemVariants}
          className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim">Today's Nutrition Target</span>
              <span className="p-2 bg-gold/10 text-gold rounded-lg"><Flame className="h-5 w-5" /></span>
            </div>
            <div className="mt-2">
              <h3 className="text-3xl font-black text-gold">
                {targets.calories ? `${targets.calories}` : '---'}
              </h3>
              <p className="text-xs text-snow-dim font-medium uppercase tracking-wider mt-1">Target Calories (kcal)</p>
            </div>

            {/* Macro brief preview */}
            <div className="grid grid-cols-4 gap-2 mt-6 pt-6 border-t border-gold/5 text-center">
              <div>
                <p className="text-xs text-snow-dim font-medium">Protein</p>
                <p className="text-sm font-bold text-snow truncate">{targets.protein ? `${targets.protein}g` : '--'}</p>
              </div>
              <div>
                <p className="text-xs text-snow-dim font-medium">Carbs</p>
                <p className="text-sm font-bold text-snow truncate">{targets.carbs ? `${targets.carbs}g` : '--'}</p>
              </div>
              <div>
                <p className="text-xs text-snow-dim font-medium">Fat</p>
                <p className="text-sm font-bold text-snow truncate">{targets.fat ? `${targets.fat}g` : '--'}</p>
              </div>
              <div>
                <p className="text-xs text-snow-dim font-medium">Fiber</p>
                <p className="text-sm font-bold text-snow truncate">{targets.fiber ? `${targets.fiber}g` : '--'}</p>
              </div>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/calculator')}
            className="w-full mt-6 bg-navy-light/45 hover:bg-navy-light/75 text-snow text-xs font-bold py-2.5 rounded-xl border border-gold/10 hover:border-gold/25 transition-all flex items-center justify-center gap-2 group"
          >
            <span>Open Calorie Tracker</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </motion.button>
        </motion.div>

        {/* Card 2: Today's Workout Card */}
        <motion.div
          variants={itemVariants}
          className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim">Today's Workout Target</span>
              <span className="p-2 bg-gold/10 text-gold rounded-lg"><Dumbbell className="h-5 w-5" /></span>
            </div>
            {hasWorkout ? (
              <div className="mt-4 space-y-2">
                <h4 className="text-lg font-bold text-gold capitalize">{todayWorkout.type}</h4>
                <p className="text-sm font-semibold text-snow">
                  {todayWorkout.exercises.length} Exercises Scheduled
                </p>
                <p className="text-xs text-snow-dim leading-relaxed">
                  Focus: {todayWorkout.exercises.slice(0, 3).map(e => e.exercise?.name || 'Exercise').join(', ')}
                  {todayWorkout.exercises.length > 3 ? '...' : ''}
                </p>
              </div>
            ) : workoutPlan ? (
              <div className="mt-4 space-y-2">
                <h4 className="text-lg font-bold text-snow">Rest & Recovery Day</h4>
                <p className="text-xs text-snow-dim leading-relaxed">
                  Give your muscles time to rebuild and grow stronger. Focus on hydration and mobility today!
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <h4 className="text-lg font-bold text-snow">No workout plan yet</h4>
                <p className="text-xs text-snow-dim leading-relaxed">
                  Let MaxxFit configure a structured training plan based on your onboarding experience.
                </p>
              </div>
            )}
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/workout-plan')}
            className="w-full bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group mt-6"
          >
            <span>{hasWorkout ? 'Start Workout' : 'View Workout Plan'}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </motion.button>
        </motion.div>

        {/* Card 3: Weight Trend Card */}
        <motion.div
          variants={itemVariants}
          className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between md:col-span-2 lg:col-span-1"
        >
          <div>
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim">Weight Trend Tracker</span>
              <span className="p-2 bg-gold/10 text-gold rounded-lg"><TrendingUp className="h-5 w-5" /></span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-snow">
                {currentWeight}
              </h3>
              <span className="text-xs text-snow-dim font-bold">kg</span>
            </div>
            {hasChange ? (
              <p className={`text-xs mt-2 font-semibold ${weightChangeColor}`}>
                {weightChangeText}
              </p>
            ) : progressLogs.length > 0 ? (
              <p className="text-xs text-snow-dim mt-2 leading-relaxed">
                Initial weight log saved. Continue logging to view your trend!
              </p>
            ) : (
              <p className="text-xs text-snow-dim mt-2 leading-relaxed">
                No weight logs recorded yet. Let's record your starting entry and observe your trajectory.
              </p>
            )}
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/progress')}
            className="w-full bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group mt-6"
          >
            <span>{progressLogs.length > 0 ? 'Log Progress' : 'Log First Entry'}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Quick Stats Row (Compact cards) */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-snow-dim px-1">Quick Health Metrics</h3>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          <motion.div
            variants={itemVariants}
            className="glass-panel p-4 rounded-xl border border-gold/5 flex items-center gap-4 hover:border-gold/20 transition-colors"
          >
            <div className="p-2 bg-gold/10 text-gold rounded-lg shrink-0"><User className="h-5 w-5" /></div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-snow-dim">BMI Index</p>
              <h4 className="text-lg font-black text-snow mt-0.5">{metrics.bmi || '---'}</h4>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="glass-panel p-4 rounded-xl border border-gold/5 flex items-center gap-4 hover:border-gold/20 transition-colors"
          >
            <div className="p-2 bg-gold/10 text-gold rounded-lg shrink-0"><Flame className="h-5 w-5" /></div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-snow-dim">BMR Target</p>
              <h4 className="text-lg font-black text-snow mt-0.5">{metrics.bmr ? `${metrics.bmr} kcal` : '---'}</h4>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="glass-panel p-4 rounded-xl border border-gold/5 flex items-center gap-4 hover:border-gold/20 transition-colors"
          >
            <div className="p-2 bg-gold/10 text-gold rounded-lg shrink-0"><Activity className="h-5 w-5" /></div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-snow-dim">TDEE Expenditure</p>
              <h4 className="text-lg font-black text-snow mt-0.5">{metrics.tdee ? `${metrics.tdee} kcal` : '---'}</h4>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
