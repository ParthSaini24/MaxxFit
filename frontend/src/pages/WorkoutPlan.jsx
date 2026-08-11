import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dumbbell,
  RefreshCw,
  Sparkles,
  Flame,
  Compass,
  User,
  Calendar,
  Heart,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  AlertCircle,
  Check,
  Trash2,
  Search,
  X
} from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import BrandedLoader from '../components/BrandedLoader';
import { useNavigate } from 'react-router-dom';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

function ExerciseMedia({ gifUrl, name, heightClass = 'h-40' }) {
  const [hovered, setHovered] = useState(false);
  const jpgUrl = gifUrl
    ? gifUrl.replace('/videos/', '/images/').replace('.gif', '.jpg')
    : '';

  return (
    <div
      className={`relative w-full ${heightClass} bg-navy/60 overflow-hidden border-b border-gold/10 flex items-center justify-center`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img
        src={hovered ? gifUrl : jpgUrl}
        alt={name}
        className="w-full h-full object-cover opacity-75 hover:opacity-90 hover:scale-105 transition-all duration-500"
        loading="lazy"
      />
      {!hovered && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy/25 transition-colors">
          <div className="p-3 bg-navy-light/85 backdrop-blur-md rounded-full border border-gold/30 text-gold shadow-lg shadow-navy/60 transition-all duration-300">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WorkoutPlan() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeDay, setActiveDay] = useState(() => {
    const daysMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return daysMap[new Date().getDay()];
  });
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Workout Completion States
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [monthlyCount, setMonthlyCount] = useState(0);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [logNotes, setLogNotes] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [loggingComplete, setLoggingComplete] = useState(false);
  const [exercisesCollapsed, setExercisesCollapsed] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [gifLoading, setGifLoading] = useState(true);
  const [gifError, setGifError] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, onConfirm: () => {}, message: '', title: '' });

  useBodyScrollLock(showCompleteDialog || Boolean(selectedExercise));

  // Exercise Library States
  const [activeTab, setActiveTab] = useState('plan');
  const [allExercises, setAllExercises] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState('');

  const fetchAllExercises = async () => {
    setLibraryLoading(true);
    setLibraryError('');
    try {
      const res = await api.get('/workout-plan/exercises');
      if (res.data.success) {
        setAllExercises(res.data.exercises);
      }
    } catch (err) {
      console.error(err);
      setLibraryError(err.response?.data?.error || 'Failed to fetch exercise library.');
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'library' && allExercises.length === 0) {
      fetchAllExercises();
    }
  }, [activeTab]);

  // Auto-expand exercises when day changes
  useEffect(() => {
    setExercisesCollapsed(false);
  }, [activeDay]);

  useEffect(() => {
    setGifLoading(true);
    setGifError(false);
  }, [selectedExercise]);

  const profile = user?.profile || {};

  const getLocalDateString = (d) => {
    const dateObj = new Date(d);
    const offset = dateObj.getTimezoneOffset();
    const localDate = new Date(dateObj.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const getDayIndex = (dayKey) => {
    if (!dayKey) return 0;
    return WEEK_DAYS.indexOf(dayKey.toLowerCase());
  };

  const getCurrentDayIndex = () => {
    const jsDay = new Date().getDay(); // 0: Sun, 1: Mon, ... 6: Sat
    return jsDay === 0 ? 6 : jsDay - 1;
  };

  const getWorkoutStatusForActiveDay = (dayKey) => {
    if (!dayKey) return { type: 'FUTURE', label: null };
    const currentIdx = getCurrentDayIndex();
    const activeIdx = getDayIndex(dayKey);
    const todayStr = getLocalDateString(new Date());

    const matchingLog = (workoutLogs || []).find(log => {
      if (!log.dayOfWeek) return false;
      return log.dayOfWeek.toLowerCase() === dayKey.toLowerCase();
    });

    if (matchingLog) {
      const logDateStr = getLocalDateString(matchingLog.date);
      if (logDateStr === todayStr) {
        return { type: 'COMPLETED_TODAY', label: 'Completed Today' };
      }
      return { type: 'COMPLETED', label: 'Completed' };
    }

    if (activeIdx > currentIdx) {
      // Future day: remove button completely
      return { type: 'FUTURE', label: null };
    } else if (activeIdx < currentIdx) {
      // Previous day: not completed
      return { type: 'NOT_COMPLETED', label: 'Not Completed' };
    } else {
      // Today: can mark as completed
      return { type: 'CAN_LOG', label: 'Mark Complete' };
    }
  };

  const daysList = [
    { key: 'monday', label: 'Mon' },
    { key: 'tuesday', label: 'Tue' },
    { key: 'wednesday', label: 'Wed' },
    { key: 'thursday', label: 'Thu' },
    { key: 'friday', label: 'Fri' },
    { key: 'saturday', label: 'Sat' },
    { key: 'sunday', label: 'Sun' }
  ];

  // Fetch workout plan on load
  const fetchWorkoutPlan = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/workout-plan');
      if (res.data.success) {
        setWorkoutPlan(res.data.workoutPlan);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to load workout plan.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch workout completion logs
  const fetchWorkoutLogs = async () => {
    try {
      const res = await api.get('/workout-log');
      if (res.data.success) {
        setWorkoutLogs(res.data.logs);
        setCurrentStreak(res.data.currentStreak);
        setMonthlyCount(res.data.monthlyCount);
      }
    } catch (err) {
      console.error('Failed to load workout completion logs:', err);
    }
  };

  useEffect(() => {
    fetchWorkoutPlan();
    fetchWorkoutLogs();

    const handleWorkoutLogged = () => {
      fetchWorkoutLogs();
    };
    window.addEventListener('workout-logged', handleWorkoutLogged);
    return () => {
      window.removeEventListener('workout-logged', handleWorkoutLogged);
    };
  }, []);

  // Submit Completed Workout
  const handleMarkCompleteSubmit = async (e) => {
    e.preventDefault();
    setLoggingComplete(true);
    setErrorMsg('');
    setSuccessMsg('');

    const currentDayData = workoutPlan?.weekSplit?.[activeDay];
    if (!currentDayData) return;

    const exercisesPayload = currentDayData.exercises.map(item => ({
      name: item.exercise?.name || 'Exercise',
      sets: item.sets,
      reps: item.reps ? item.reps.toString() : '10-12',
      muscleGroup: item.exercise?.muscleGroup,
      equipment: item.exercise?.equipment
    }));

    try {
      const res = await api.post('/workout-log', {
        date: logDate,
        workoutType: currentDayData.type,
        dayOfWeek: activeDay,
        exercises: exercisesPayload,
        notes: logNotes
      });

      if (res.data.success) {
        setSuccessMsg(`Workout logged successfully for ${new Date(logDate).toLocaleDateString()}!`);
        fetchWorkoutLogs();
        setShowCompleteDialog(false);
        setLogNotes('');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to log workout completion.');
    } finally {
      setLoggingComplete(false);
    }
  };

  // Delete Workout Log
  const handleDeleteLog = (id) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Workout Log',
      message: 'Are you sure you want to delete this workout log? This action cannot be undone.',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: async () => {
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await api.delete(`/workout-log/${id}`);
          if (res.data.success) {
            setSuccessMsg('Workout log entry deleted.');
            fetchWorkoutLogs();
            setTimeout(() => setSuccessMsg(''), 3000);
          }
        } catch (err) {
          console.error(err);
          setErrorMsg(err.response?.data?.error || 'Failed to delete workout log.');
        }
      }
    });
  };

  // Handle plan regeneration
  const handleRegenerate = async () => {
    if (!user?.profile?.hasSetRestDays) {
      setConfirmConfig({
        isOpen: true,
        title: 'Customize Rest Days?',
        message: 'You have not configured your preferred rest days yet (currently defaulting to Saturday & Sunday). Would you like to customize them in your profile first, or continue and regenerate with defaults?',
        confirmText: 'Go to Profile',
        cancelText: 'Use Defaults',
        isDestructive: false,
        onConfirm: () => {
          navigate('/profile');
        },
        onCancel: () => {
          setConfirmConfig(prev => ({ ...prev, isOpen: false }));
          executeRegenerate();
        }
      });
      return;
    }

    executeRegenerate();
  };

  const executeRegenerate = async () => {
    setRegenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/workout-plan/regenerate');
      if (res.data.success) {
        setWorkoutPlan(res.data.workoutPlan);
        setSuccessMsg('Successfully generated a fresh weekly workout split!');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to regenerate workout split.');
    } finally {
      setRegenerating(false);
    }
  };

  // Helper to determine active split name or badge for a day
  const getDaySplitType = (dayKey) => {
    const dayData = workoutPlan?.weekSplit?.[dayKey];
    if (!dayData || dayData.type === 'Rest') return 'Rest';
    return dayData.type.split(' ')[0] + ' ' + (dayData.type.split(' ')[1] || '');
  };

  // Current active day's exercises
  const currentDayData = workoutPlan?.weekSplit?.[activeDay] || { type: 'Rest', exercises: [] };
  const isRestDay = currentDayData.type === 'Rest' || currentDayData.exercises.length === 0;

  // Visual difficulty color helper
  const getDifficultyColor = (diff) => {
    const clean = (diff || '').toLowerCase().trim();
    if (clean === 'beginner') return 'text-green-400 bg-green-500/10 border-green-500/10';
    if (clean === 'intermediate') return 'text-gold bg-gold/10 border-gold/10';
    return 'text-red-400 bg-red-500/10 border-red-500/10';
  };

  // Visual muscle group color helper
  const getMuscleBadgeColor = (muscle) => {
    switch (muscle) {
      case 'Chest': return 'text-rose-400 bg-rose-500/10 border-rose-500/10';
      case 'Back': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/10';
      case 'Legs': return 'text-violet-400 bg-violet-500/10 border-violet-500/10';
      case 'Shoulders': return 'text-amber-400 bg-amber-500/10 border-amber-500/10';
      case 'Arms': return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/10';
      case 'Core': return 'text-orange-400 bg-orange-500/10 border-orange-500/10';
      case 'Cardio': return 'text-teal-400 bg-teal-500/10 border-teal-500/10';
      default: return 'text-snow bg-navy-light/40 border-gold/10';
    }
  };

  // Get dynamic split strategy string based on the actual workout split
  const getSplitStrategy = () => {
    if (!workoutPlan?.weekSplit) return 'No split active';

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const activeDays = days.filter(day => {
      const dayData = workoutPlan.weekSplit[day];
      return dayData && dayData.type !== 'Rest' && dayData.exercises?.length > 0;
    });

    const activeCount = activeDays.length;
    if (activeCount === 0) return 'Rest Days Only';

    const types = [];
    days.forEach(day => {
      const dayData = workoutPlan.weekSplit[day];
      if (dayData && dayData.type !== 'Rest' && dayData.exercises?.length > 0) {
        const cleanType = dayData.type
          .split(' Day')[0]
          .split(' (')[0]
          .trim();
        if (!types.includes(cleanType)) {
          types.push(cleanType);
        }
      }
    });

    return `${activeCount}-Day (${types.join('/')}) Split`;
  };

  // Filtered exercises for the library
  const filteredExercises = allExercises.filter(ex => {
    const matchesSearch = !searchQuery || ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMuscle = !selectedMuscle || ex.muscleGroup === selectedMuscle;
    const matchesDiff = !selectedDifficulty || 
      (ex.difficultyLevel || ex.difficulty || '').toLowerCase() === selectedDifficulty.toLowerCase();
    const matchesEquip = !selectedEquipment || 
      (ex.equipment || '').toLowerCase().includes(selectedEquipment.toLowerCase());
    return matchesSearch && matchesMuscle && matchesDiff && matchesEquip;
  });

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Workout <span className="text-gold">Plan</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Follow a structured training program optimized for your goal, schedule, and experience level.
          </p>
        </div>

        {/* Tab Selection & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          <div className="flex bg-navy-light/45 p-1 rounded-xl border border-gold/15 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('plan')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-bold transition-all text-center ${
                activeTab === 'plan'
                  ? 'bg-gold text-navy shadow-md shadow-gold/10'
                  : 'text-snow hover:text-gold-hover'
              }`}
            >
              My Plan
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-bold transition-all text-center ${
                activeTab === 'library'
                  ? 'bg-gold text-navy shadow-md shadow-gold/10'
                  : 'text-snow hover:text-gold-hover'
              }`}
            >
              Exercise Library
            </button>
          </div>

          {activeTab === 'plan' && (
            <button
              onClick={handleRegenerate}
              disabled={regenerating || loading}
              className="flex items-center justify-center gap-2 bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-gold/5 transition-colors disabled:opacity-55 w-full sm:w-auto cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
              <span>Regenerate Split</span>
            </button>
          )}
        </div>
      </div>

      {!user?.profile?.hasSetRestDays && (
        <div className="bg-amber-950/40 text-amber-200 border border-amber-500/20 p-4 rounded-xl text-xs flex gap-3 items-center">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />
          <div className="flex-1">
            <span className="font-bold uppercase tracking-wider block mb-1">Update Rest Day Preferences</span>
            <p className="leading-relaxed">You are currently using default rest days (Saturday & Sunday). Please update your preferences in your Profile page or when regenerating your plan to customize your schedule.</p>
          </div>
          <button 
            onClick={() => navigate('/profile')} 
            className="bg-gold text-navy font-bold py-1.5 px-3 rounded-lg text-[10px] hover:bg-gold-hover transition-colors whitespace-nowrap cursor-pointer"
          >
            Go to Profile
          </button>
        </div>
      )}

      {/* Notifications */}
      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-950/40 border border-red-500/20 text-red-200 p-3 rounded-lg text-sm flex items-center gap-2"
          >
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-gold/10 border border-gold/20 text-gold-hover p-3 rounded-lg text-sm flex items-center gap-2"
          >
            <Sparkles className="h-5 w-5 text-gold shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <BrandedLoader size="lg" />
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'plan' ? (
            <div className="space-y-6">
              {/* Weekday selector navigation bar */}
              <div className="glass-panel p-2 rounded-2xl border border-gold/15 flex overflow-x-auto gap-2 scrollbar-none">
                {daysList.map((day) => {
                  const active = activeDay === day.key;
                  const typeLabel = getDaySplitType(day.key);
                  const rest = typeLabel === 'Rest';

                  return (
                    <motion.button
                      key={day.key}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveDay(day.key)}
                      className={`flex-1 min-w-[76px] py-3 px-2 rounded-xl text-center transition-all flex flex-col items-center justify-center relative ${active
                        ? 'text-navy font-bold shadow-lg shadow-gold/15'
                        : 'hover:bg-navy-light/45 text-snow hover:text-gold-hover'
                        }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="active-day-pill"
                          className="absolute inset-0 bg-gold rounded-xl -z-10"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      <span className="text-xs uppercase tracking-wider block opacity-75 font-semibold z-10">{day.label}</span>
                      <span className={`text-[10px] mt-1 font-bold z-10 ${active
                        ? 'text-navy/85'
                        : rest
                          ? 'text-snow-dim'
                          : 'text-gold'
                        }`}>
                        {typeLabel}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Main Layout Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left/Middle: Selected Day's Workout Details */}
                <div className="lg:col-span-2 space-y-6">
                  <AnimatePresence mode="wait">
                    {isRestDay ? (
                      <motion.div
                        key="rest-day"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-panel p-8 rounded-3xl border border-gold/15 flex flex-col items-center justify-center text-center space-y-6 min-h-[380px]"
                      >
                        <div className="p-4 bg-gold/10 text-gold rounded-full border border-gold/15">
                          <Heart className="h-10 w-10 animate-pulse" />
                        </div>
                        <div className="space-y-2 max-w-md">
                          <h3 className="text-2xl font-black text-snow">Rest & Recovery Day</h3>
                          <p className="text-sm text-snow-dim leading-relaxed">
                            "Recovery is where the magic happens. Let your muscles heal, repair, and grow stronger today."
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-lg pt-6 border-t border-gold/5 text-center">
                          <div className="bg-navy/40 p-3.5 rounded-xl border border-gold/5">
                            <span className="text-gold font-bold block mb-1">Active Recovery</span>
                            <p className="text-[10px] text-snow-dim leading-normal">Light stretching, mobility work, or a gentle walk.</p>
                          </div>
                          <div className="bg-navy/40 p-3.5 rounded-xl border border-gold/5">
                            <span className="text-gold font-bold block mb-1">Nutrition Focus</span>
                            <p className="text-[10px] text-snow-dim leading-normal">Keep protein intake high to support muscle protein synthesis.</p>
                          </div>
                          <div className="bg-navy/40 p-3.5 rounded-xl border border-gold/5">
                            <span className="text-gold font-bold block mb-1">Hydration</span>
                            <p className="text-[10px] text-snow-dim leading-normal">Drink plenty of water and rest for at least 7-8 hours.</p>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="workout-day"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-6"
                      >
                        {/* Header bar of workout day */}
                        <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-gold/15 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
                          <div>
                            <h3 className="text-lg sm:text-xl font-bold text-snow capitalize">{activeDay}'s Session</h3>
                            <p className="text-xs text-gold font-semibold tracking-wider mt-0.5">{currentDayData.type}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                            {(() => {
                              const status = getWorkoutStatusForActiveDay(activeDay);
                              if (status.type === 'COMPLETED_TODAY') {
                                return (
                                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-sm shrink-0">
                                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                    <span>Completed Today</span>
                                  </div>
                                );
                              }
                              if (status.type === 'COMPLETED') {
                                return (
                                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-sm shrink-0">
                                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                    <span>Completed</span>
                                  </div>
                                );
                              }
                              if (status.type === 'NOT_COMPLETED') {
                                return (
                                  <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-sm shrink-0">
                                    <X className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                                    <span>Not Completed</span>
                                  </div>
                                );
                              }
                              if (status.type === 'CAN_LOG') {
                                return (
                                  <button
                                    onClick={() => {
                                      setLogDate(new Date().toISOString().split('T')[0]);
                                      setShowCompleteDialog(true);
                                    }}
                                    className="bg-gold hover:bg-gold-hover text-navy text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-md transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Mark Complete</span>
                                  </button>
                                );
                              }
                              // Future days: return null (no button displayed)
                              return null;
                            })()}
                            <button
                              onClick={() => setExercisesCollapsed(!exercisesCollapsed)}
                              className="bg-gold/15 border border-gold/25 hover:bg-gold/25 text-gold px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
                              title="Toggle Exercises List"
                            >
                              <span>{currentDayData.exercises.length} Exercises</span>
                              {exercisesCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Exercises list with large thumbnail/GIF banners */}
                        <AnimatePresence mode="wait">
                          {!exercisesCollapsed && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-hidden"
                            >
                              {currentDayData.exercises.map((item, idx) => {
                                const ex = item.exercise;
                                if (!ex) return null;
                                return (
                                  <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 110,
                                      damping: 16,
                                      delay: idx * 0.05
                                    }}
                                    onClick={() => setSelectedExercise(ex)}
                                    className="glass-panel overflow-hidden rounded-2xl border border-gold/15 hover:border-gold/35 cursor-pointer transition-all flex flex-col justify-between hover:scale-[1.02] active:scale-95 hover:shadow-xl hover:shadow-gold/5 group"
                                  >
                                    <ExerciseMedia gifUrl={ex.gifUrl} name={ex.name} heightClass="h-40" />

                                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                      <div className="space-y-3">
                                        <div className="flex justify-between items-start gap-2">
                                          <h4 className="font-bold text-snow text-base leading-tight group-hover:text-gold transition-colors">{ex.name}</h4>
                                          <span className={`shrink-0 border px-2 py-0.5 rounded text-[10px] font-bold capitalize ${getDifficultyColor(ex.difficultyLevel || ex.difficulty)}`}>
                                            {ex.difficultyLevel || ex.difficulty}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                          <span className={`border px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${getMuscleBadgeColor(ex.muscleGroup)}`}>
                                            {ex.muscleGroup}
                                          </span>
                                          <span className="bg-navy-light/45 border border-gold/10 text-snow-dim px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                                            {ex.equipment}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="pt-4 border-t border-gold/5 flex justify-between items-center">
                                        <span className="text-xs text-snow-dim font-medium uppercase tracking-wider">Targets</span>
                                        <div className="flex items-center gap-1.5 text-gold font-black text-sm">
                                          <span>{item.sets} Sets</span>
                                          <span className="text-snow-dim/40 text-xs">x</span>
                                          <span>{item.reps} Reps</span>
                                        </div>
                                      </div>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Right: Program Parameters / Target Summary Panel */}
                <div className="space-y-6">
                  {/* Program Overview */}
                  <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2">Program Parameters</span>

                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <span className="p-2 bg-gold/10 text-gold rounded-lg"><TrendingUp className="h-4 w-4" /></span>
                        <div>
                          <span className="text-[10px] text-snow-dim font-bold block uppercase tracking-wider">Primary Target</span>
                          <span className="text-sm font-bold text-snow capitalize">{user?.profile?.fitnessGoal?.replace('_', ' ') || 'General Health'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="p-2 bg-gold/10 text-gold rounded-lg"><User className="h-4 w-4" /></span>
                        <div>
                          <span className="text-[10px] text-snow-dim font-bold block uppercase tracking-wider">Experience Level</span>
                          <span className="text-sm font-bold text-snow capitalize">{user?.profile?.experienceLevel || 'Beginner'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="p-2 bg-gold/10 text-gold rounded-lg"><Compass className="h-4 w-4" /></span>
                        <div>
                          <span className="text-[10px] text-snow-dim font-bold block uppercase tracking-wider">Split Strategy</span>
                          <span className="text-sm font-bold text-snow capitalize">
                            {getSplitStrategy()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tips & Recommendations Panel */}
                  <div className="glass-panel p-6 rounded-2xl border border-gold/15 text-xs text-snow-dim space-y-3 leading-relaxed">
                    <div className="flex items-center gap-2 text-snow font-bold mb-2">
                      <Flame className="h-4 w-4 text-gold" />
                      <span>Progressive Overload</span>
                    </div>
                    <p>
                      To build muscle and gain strength, focus on increasing the weight or number of repetitions slightly week-over-week.
                    </p>
                    <p>
                      Rest between sets should be:
                      <span className="text-gold block font-semibold mt-1">• Compound Lift (Squat/Bench): 2-3 mins</span>
                      <span className="text-gold block font-semibold">• Accessories (Curls/Raises): 60-90 secs</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Workout Stats & History section */}
              <div className="mt-8 border-t border-gold/10 pt-8 space-y-6">
                <h3 className="text-xl font-extrabold text-snow tracking-tight flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-gold" />
                  <span>Training History & Metrics</span>
                </h3>

                {/* Streak & Monthly metrics cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="glass-panel p-5 rounded-2xl border border-gold/15 flex items-center gap-4">
                    <div className="p-3.5 bg-gold/10 text-gold rounded-xl shrink-0">
                      <Flame className="h-7 w-7 animate-pulse" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-snow-dim uppercase tracking-wider block">Training Streak</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-snow">{currentStreak}</span>
                        <span className="text-xs font-bold text-snow-dim">consecutive days</span>
                      </div>
                      <span className="text-[9px] text-snow-dim block mt-0.5">Keep the fire burning!</span>
                    </div>
                  </div>

                  <div className="glass-panel p-5 rounded-2xl border border-gold/15 flex items-center gap-4">
                    <div className="p-3.5 bg-gold/10 text-gold rounded-xl shrink-0">
                      <Sparkles className="h-7 w-7" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-snow-dim uppercase tracking-wider block">Workouts This Month</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-snow">{monthlyCount}</span>
                        <span className="text-xs font-bold text-snow-dim">sessions</span>
                      </div>
                      <span className="text-[9px] text-snow-dim block mt-0.5">Fantastic progress this calendar month.</span>
                    </div>
                  </div>
                </div>

                {/* Workout History Table */}
                <div className="glass-panel p-6 rounded-2xl border border-gold/15">
                  <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
                    Workout Logs List
                  </span>

                  {workoutLogs.length === 0 ? (
                    <p className="text-xs text-snow-dim italic text-center py-6">
                      No logged workout sessions yet. Mark active days as complete to build your streak!
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-gold/10 text-snow-dim font-bold">
                            <th className="pb-3 pr-2">Date</th>
                            <th className="pb-3 pr-2">Workout Name</th>
                            <th className="pb-3 pr-2 hidden md:table-cell">Exercises Done</th>
                            <th className="pb-3 pr-2 hidden sm:table-cell">Notes</th>
                            <th className="pb-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gold/5">
                          <AnimatePresence initial={false}>
                            {workoutLogs.map((log) => {
                              const localDate = new Date(log.date).toLocaleDateString('en-US', {
                                weekday: 'short',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              });

                              return (
                                <motion.tr
                                  key={log._id}
                                  initial={{ opacity: 0, x: -30, scale: 0.95 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: 30, scale: 0.95 }}
                                  transition={{ type: "spring", stiffness: 140, damping: 14 }}
                                  className="hover:bg-navy-light/10 transition-colors"
                                >
                                  <td className="py-4 pr-2 font-medium text-snow flex items-center gap-2">
                                    <Calendar className="h-3.5 w-3.5 text-gold shrink-0" />
                                    <span>{localDate}</span>
                                  </td>
                                  <td className="py-4 pr-2 text-snow font-bold capitalize">
                                    {log.workoutType}
                                  </td>
                                  <td className="py-4 pr-2 text-snow-dim hidden md:table-cell max-w-xs truncate">
                                    {log.exercises.map(e => e.name).join(', ')}
                                  </td>
                                  <td className="py-4 pr-2 text-snow-dim italic hidden sm:table-cell max-w-xs truncate">
                                    {log.notes || '—'}
                                  </td>
                                  <td className="py-4 text-right">
                                    <button
                                      onClick={() => handleDeleteLog(log._id)}
                                      className="p-2 text-snow-dim hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                      title="Delete Log"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                </motion.tr>
                              );
                            })}
                          </AnimatePresence>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Exercise Library View */
            <div className="space-y-6">
              {/* Search & Filters */}
              <div className="glass-panel p-5 rounded-2xl border border-gold/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Search Bar */}
                <div className="space-y-1 relative">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Search Exercises</label>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-snow-dim/40" />
                    <input
                      type="text"
                      placeholder="Search name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full glass-input pl-10 pr-4 py-2 rounded-xl text-snow text-xs placeholder:text-snow-dim/40 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Muscle Group Filter */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Target Muscle</label>
                  <select
                    value={selectedMuscle}
                    onChange={(e) => setSelectedMuscle(e.target.value)}
                    className="w-full glass-input px-4 py-2.5 rounded-xl text-snow text-xs cursor-pointer focus:outline-none"
                  >
                    <option value="">All Muscles</option>
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Legs">Legs</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="Cardio">Cardio</option>
                  </select>
                </div>

                {/* Difficulty Level Filter */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Difficulty</label>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="w-full glass-input px-4 py-2.5 rounded-xl text-snow text-xs cursor-pointer focus:outline-none"
                  >
                    <option value="">All Difficulties</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                {/* Equipment Filter */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Equipment</label>
                  <select
                    value={selectedEquipment}
                    onChange={(e) => setSelectedEquipment(e.target.value)}
                    className="w-full glass-input px-4 py-2.5 rounded-xl text-snow text-xs cursor-pointer focus:outline-none"
                  >
                    <option value="">All Equipment</option>
                    <option value="Barbell">Barbell</option>
                    <option value="Dumbbell">Dumbbell</option>
                    <option value="Machine">Machine</option>
                    <option value="Bodyweight">Bodyweight</option>
                    <option value="Cable">Cable</option>
                    <option value="Kettlebell">Kettlebell</option>
                    <option value="Bands">Bands</option>
                  </select>
                </div>
              </div>

              {libraryLoading ? (
                <div className="flex h-64 items-center justify-center">
                  <BrandedLoader size="lg" />
                </div>
              ) : libraryError ? (
                <div className="bg-red-950/40 border border-red-500/20 text-red-200 p-4 rounded-xl text-xs flex gap-3 items-center">
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
                  <p className="leading-relaxed">{libraryError}</p>
                </div>
              ) : filteredExercises.length === 0 ? (
                <div className="glass-panel p-8 rounded-3xl border border-gold/15 flex flex-col items-center justify-center text-center py-16 space-y-3">
                  <p className="text-base font-bold text-snow">No exercises found matching your filters.</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedMuscle('');
                      setSelectedDifficulty('');
                      setSelectedEquipment('');
                    }}
                    className="text-xs text-gold font-bold hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredExercises.map((ex, idx) => (
                    <motion.div
                      key={ex._id || idx}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                      onClick={() => setSelectedExercise(ex)}
                      className="glass-panel overflow-hidden rounded-2xl border border-gold/15 hover:border-gold/35 cursor-pointer transition-all flex flex-col justify-between hover:scale-[1.03] active:scale-95 hover:shadow-xl hover:shadow-gold/5 group"
                    >
                      <ExerciseMedia gifUrl={ex.gifUrl} name={ex.name} heightClass="h-44" />

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-bold text-snow text-base leading-tight group-hover:text-gold transition-colors">{ex.name}</h4>
                            <span className={`shrink-0 border px-2 py-0.5 rounded text-[10px] font-bold capitalize ${getDifficultyColor(ex.difficultyLevel || ex.difficulty)}`}>
                              {ex.difficultyLevel || ex.difficulty}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span className={`border px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${getMuscleBadgeColor(ex.muscleGroup)}`}>
                              {ex.muscleGroup}
                            </span>
                            <span className="bg-navy-light/45 border border-gold/10 text-snow-dim px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                              {ex.equipment}
                            </span>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-gold/5 flex justify-between items-center text-xs text-snow-dim font-medium">
                          <span>Click to view guide</span>
                          <ChevronRight className="h-4 w-4 text-gold group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mark Complete Modal */}
      {showCompleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-panel w-full max-w-md p-6 rounded-2xl border border-gold/15 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <div className="flex justify-between items-center border-b border-gold/5 pb-2">
              <h3 className="text-lg font-bold text-snow flex items-center gap-2">
                <Check className="h-5 w-5 text-gold" />
                <span>Log Workout Completion</span>
              </h3>
              <button
                onClick={() => setShowCompleteDialog(false)}
                className="p-1 hover:bg-navy-light/45 rounded-lg text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleMarkCompleteSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">Completion Date</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs"
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">Workout notes (Optional)</label>
                <textarea
                  placeholder="How did the session feel? Notes about weights, reps, energy level, etc."
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs h-24 resize-none focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompleteDialog(false)}
                  className="px-4 py-2 bg-navy-light/45 text-snow-dim rounded-xl hover:bg-navy-light/65 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loggingComplete}
                  className="px-4 py-2 bg-gold hover:bg-gold-hover text-navy font-bold rounded-xl text-xs flex items-center gap-1.5 disabled:opacity-55"
                >
                  {loggingComplete ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Log Completed</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Enlarged, Responsive Two-Column Exercise Details Modal */}
      <AnimatePresence>
        {selectedExercise && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-md">
            {/* Backdrop click to close */}
            <div className="absolute inset-0" onClick={() => setSelectedExercise(null)}></div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-navy-light/95 border border-gold/20 p-6 md:p-8 rounded-2xl shadow-2xl overflow-y-auto max-h-[90vh] overscroll-contain z-10 glass-panel"
            >
              {/* Close button */}
              <button
                onClick={() => setSelectedExercise(null)}
                className="absolute top-4 right-4 p-2 text-snow-dim hover:text-snow hover:bg-navy/40 rounded-lg transition-colors z-20"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
                
                {/* Left side: Looping GIF Form Visualizer (Col-span 7) */}
                <div className="md:col-span-7 space-y-4">
                  {selectedExercise.gifUrl && !gifError ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-snow-dim uppercase tracking-wider">Form Visualizer</h4>
                      <div className="w-full h-64 md:h-[420px] bg-navy/60 rounded-2xl border border-gold/15 flex items-center justify-center p-2 overflow-hidden relative shadow-inner">
                        {/* Loading Spinner */}
                        {gifLoading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-navy/60 backdrop-blur-xs rounded-xl">
                            <BrandedLoader size="sm" />
                          </div>
                        )}

                        {/* Animated GIF */}
                        <img
                          src={selectedExercise.gifUrl}
                          alt={`${selectedExercise.name} Form Guide`}
                          onLoad={() => setGifLoading(false)}
                          onError={() => {
                            setGifLoading(false);
                            setGifError(true);
                          }}
                          className={`max-h-full max-w-full object-contain rounded-xl transition-opacity duration-300 ${gifLoading ? 'opacity-0' : 'opacity-100'}`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-64 md:h-[420px] bg-navy/60 rounded-2xl border border-gold/15 flex items-center justify-center p-6 text-center">
                      <p className="text-xs text-snow-dim italic">No demonstration animation available for this exercise.</p>
                    </div>
                  )}
                </div>

                {/* Right side: Details & Cues (Col-span 5) */}
                <div className="md:col-span-5 space-y-6">
                  {/* Title / Badges */}
                  <div className="space-y-3">
                    <span className="text-[10px] bg-gold/10 text-gold border border-gold/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider inline-block">
                      Exercise Details
                    </span>
                    <h3 className="text-2xl md:text-3xl font-black text-snow leading-tight">{selectedExercise.name}</h3>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className={`border px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${getMuscleBadgeColor(selectedExercise.muscleGroup)}`}>
                        {selectedExercise.muscleGroup}
                      </span>
                      <span className="bg-navy-light/45 border border-gold/10 text-snow-dim px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                        {selectedExercise.equipment}
                      </span>
                      <span className={`border px-2 py-0.5 rounded text-[10px] font-bold capitalize ${getDifficultyColor(selectedExercise.difficultyLevel || selectedExercise.difficulty)}`}>
                        {selectedExercise.difficultyLevel || selectedExercise.difficulty}
                      </span>
                    </div>
                  </div>

                  {/* Execution Cues list */}
                  <div className="border-t border-gold/10 pt-4 space-y-3">
                    <h4 className="text-xs font-bold text-snow-dim uppercase tracking-wider">Execution Cues</h4>
                    {selectedExercise.formCues && selectedExercise.formCues.length > 0 ? (
                      <ul className="space-y-3">
                        {selectedExercise.formCues.map((cue, i) => (
                          <li key={i} className="flex items-start gap-3 text-xs text-snow font-medium leading-normal">
                            <span className="h-5 w-5 bg-gold/15 border border-gold/35 rounded-full flex items-center justify-center shrink-0 text-gold font-bold text-[10px] mt-0.5">
                              {i + 1}
                            </span>
                            <span className="pt-0.5">{cue}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-snow-dim italic">
                        Follow standard range of motion instructions for this exercise.
                      </p>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        cancelText={confirmConfig.cancelText}
        onCancel={confirmConfig.onCancel}
        isDestructive={confirmConfig.isDestructive}
      />
    </div>
  );
}
