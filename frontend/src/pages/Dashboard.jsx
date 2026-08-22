import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Dumbbell,
  TrendingUp,
  Activity,
  ArrowRight,
  Plus,
  CheckCircle2,
  Droplets,
  Trophy,
  Award,
  Zap,
  BrainCircuit,
  Settings,
  Eye,
  EyeOff,
  Clock,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Utensils,
  BarChart3,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import api, { dashboardAPI } from '../services/api';
import leagueService from '../services/leagueService';
import LeagueHeroCard from '../components/league/LeagueHeroCard';
import LeagueTimeline from '../components/league/LeagueTimeline';
import LeagueHistory from '../components/league/LeagueHistory';
import PromotionModal from '../components/league/PromotionModal';
import { DemotionBanner } from '../components/league/NotificationComponents';
import LeagueWelcomeModal from '../components/league/LeagueWelcomeModal';
import LeagueRoadmap from '../components/league/LeagueRoadmap';
import { LeagueHeroSkeleton } from '../components/league/LeagueSkeleton';
import LeagueErrorState from '../components/league/LeagueErrorState';
import { formatWeight, kgToLbs } from '../utils/validation';
import useBodyScrollLock from '../hooks/useBodyScrollLock';
import { getAchievementActionPath } from '../utils/achievementUtils';

const BACKGROUND_IMAGES = [
  'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=70',
  'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=70',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=70',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=70',
  'https://images.unsplash.com/photo-1483721310020-03333e577078?auto=format&fit=crop&w=1200&q=70'
];

const TIME_BASED_QUOTES = {
  morning: [
    'Wake up with determination, go to bed with satisfaction.',
    'Fuel your morning. Win your day.',
    'Early mornings build strong futures.',
    'Today is a brand new opportunity to excel.'
  ],
  afternoon: [
    'Consistency beats intensity.',
    'Midday momentum: push through the wall.',
    'Your body can stand almost anything. It is your mind that you have to convince.',
    'Small progress is still progress.'
  ],
  evening: [
    'Finish the day stronger than you started.',
    'Evening focus builds tomorrow’s victories.',
    'Rest your body, fuel your growth.',
    'Every rep counted today.'
  ],
  night: [
    'Recovery is where muscle is built.',
    'Rest, hydrate, and prepare for tomorrow.',
    'Great job today. Rest well, Athlete.',
    'Quiet nights lay the foundation for explosive mornings.'
  ]
};

const DEFAULT_PREFERENCES = {
  hero: true,
  score: true,
  progress: true,
  timeline: true,
  hydration: true,
  recovery: true,
  pbs: true,
  analytics: true,
  insights: true,
  achievements: true,
  workout: true,
  quickActions: true
};

const floatGlowStyle = `
  @keyframes floatGlow {
    0%, 100% { transform: translateY(-50%) translate(0, 0) scale(1); opacity: 0.5; }
    50% { transform: translateY(-50%) translate(-20px, -10px) scale(1.15); opacity: 0.8; }
  }
  .animate-float-glow {
    animation: floatGlow 10s ease-in-out infinite;
  }
  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  .skeleton-shimmer {
    background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.8s infinite;
  }
`;

const CircularProgressRing = ({ value, max, size = 80, strokeWidth = 8, color = "#FBBF24", label, sublabel, icon: Icon }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(251, 191, 36, 0.1)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {Icon && <Icon className="h-4 w-4 text-gold mb-0.5" />}
          <span className="text-xs font-black text-snow leading-none">{Math.round(value)}</span>
          <span className="text-[9px] text-snow-dim font-bold uppercase mt-0.5 leading-none">{Math.round(percentage)}%</span>
        </div>
      </div>
      {label && <p className="text-xs font-bold text-snow mt-2 text-center">{label}</p>}
      {sublabel && <p className="text-[10px] text-snow-dim font-medium text-center">{sublabel}</p>}
    </div>
  );
};

// Performance-optimized Background Image Rotator (isolated re-renders)
const HeroBackgroundRotator = React.memo(() => {
  const [currentBgIndex, setCurrentBgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBgIndex(prev => (prev + 1) % BACKGROUND_IMAGES.length);
    }, 9000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {BACKGROUND_IMAGES.map((imgUrl, idx) => (
        <motion.div
          key={imgUrl}
          initial={{ opacity: 0 }}
          animate={{ opacity: idx === currentBgIndex ? 0.85 : 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${imgUrl})`,
            maskImage: 'linear-gradient(to right, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 40%, rgba(0,0,0,1) 75%)',
            WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 40%, rgba(0,0,0,1) 75%)'
          }}
        />
      ))}
    </div>
  );
});

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [motivationalQuote, setMotivationalQuote] = useState('');
  const [summary, setSummary] = useState(null);

  const [activeTab, setActiveTab] = useState('nutrition');
  const [selectedDayIndex, setSelectedDayIndex] = useState(null);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [widgetPrefs, setWidgetPrefs] = useState(() => {
    const saved = localStorage.getItem('maxxfit_dashboard_prefs');
    return saved ? JSON.parse(saved) : DEFAULT_PREFERENCES;
  });

  const toggleWidget = (key) => {
    const updated = { ...widgetPrefs, [key]: !widgetPrefs[key] };
    setWidgetPrefs(updated);
    localStorage.setItem('maxxfit_dashboard_prefs', JSON.stringify(updated));
  };

  // Determine Time-of-Day theme
  const timeInfo = useMemo(() => {
    const hours = new Date().getHours();
    if (hours >= 5 && hours < 12) {
      return {
        slot: 'morning',
        greeting: 'Good Morning',
        icon: Sunrise,
        badgeText: 'Golden Morning Energy',
        gradient: 'from-amber-500/20 via-navy/90 to-navy'
      };
    } else if (hours >= 12 && hours < 17) {
      return {
        slot: 'afternoon',
        greeting: 'Good Afternoon',
        icon: Sun,
        badgeText: 'Active Peak Performance',
        gradient: 'from-gold/25 via-navy/90 to-navy'
      };
    } else if (hours >= 17 && hours < 22) {
      return {
        slot: 'evening',
        greeting: 'Good Evening',
        icon: Sunset,
        badgeText: 'Focused Evening Drive',
        gradient: 'from-indigo-900/40 via-navy/90 to-navy'
      };
    } else {
      return {
        slot: 'night',
        greeting: 'Restful Night',
        icon: Moon,
        badgeText: 'Calm Night Recovery',
        gradient: 'from-slate-900/60 via-navy/90 to-navy'
      };
    }
  }, []);

  // Preload & setup quote
  useEffect(() => {
    const quotes = TIME_BASED_QUOTES[timeInfo.slot] || TIME_BASED_QUOTES.morning;
    setMotivationalQuote(quotes[Math.floor(Math.random() * quotes.length)]);

    const img = new Image();
    img.src = BACKGROUND_IMAGES[0];
  }, [timeInfo]);

  // Fetch Real-time Dashboard Summary from Backend
  const loadDashboardSummary = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const res = await dashboardAPI.getSummary();
      if (res.data.success) {
        setSummary(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load live dashboard summary:', err);
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  // League & XP System States (Batched to prevent cascade re-renders)
  const [leagueData, setLeagueData] = useState({
    status: null,
    progress: null,
    season: null,
    transactions: [],
    events: [],
    history: [],
    loading: true,
    error: null
  });

  const [showRoadmapModal, setShowRoadmapModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionEventToCelebrate, setPromotionEventToCelebrate] = useState(null);
  const [showDemotionBanner, setShowDemotionBanner] = useState(true);
  const [isXpFeedOpen, setIsXpFeedOpen] = useState(false);

  const loadLeagueData = useCallback(async () => {
    try {
      const [statusRes, progressRes, seasonRes, txnsRes, eventsRes, historyRes] = await Promise.all([
        leagueService.getStatus(),
        leagueService.getProgress(),
        leagueService.getSeason(),
        leagueService.getTransactions({ limit: 10 }),
        leagueService.getEvents({ limit: 10 }),
        leagueService.getHistory()
      ]);

      const status = statusRes.data.success ? statusRes.data : null;
      const progress = progressRes.data.success ? progressRes.data : null;
      const season = seasonRes.data.success ? seasonRes.data : null;
      const transactions = txnsRes.data.success ? (txnsRes.data.transactions || []) : [];
      const events = eventsRes.data.success ? (eventsRes.data.events || []) : [];
      const history = historyRes.data.success ? (historyRes.data.history || []) : [];

      if (status && status.hasSeenLeagueIntro === false) {
        setShowWelcomeModal(true);
      }

      const recentPromo = events.find(e => e.type === 'promotion');
      if (recentPromo) {
        const celebratedId = localStorage.getItem(`maxxfit_celebrated_${recentPromo._id}`);
        if (!celebratedId) {
          setPromotionEventToCelebrate(recentPromo);
          setShowPromotionModal(true);
        }
      }

      setLeagueData({
        status,
        progress,
        season,
        transactions,
        events,
        history,
        loading: false,
        error: null
      });
    } catch (err) {
      console.error('Failed to load league data:', err);
      setLeagueData(prev => ({
        ...prev,
        loading: false,
        error: 'Unable to load league progression data.'
      }));
    }
  }, []);

  useEffect(() => {
    loadDashboardSummary(true);
    loadLeagueData();
  }, [loadDashboardSummary, loadLeagueData]);

  const [selectedAchievement, setSelectedAchievement] = useState(null);
  useBodyScrollLock(Boolean(selectedAchievement));

  // Quick Water Adder with instant DB sync & refetch
  const handleAddWater = async (amount) => {
    const getLocalDateString = (d = new Date()) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    try {
      await api.post('/water', { amount, date: getLocalDateString() });
      await loadDashboardSummary(false);
    } catch (err) {
      console.error('Failed to log water:', err);
    }
  };

  // Extracted live values
  const profile = user?.profile || {};
  const targets = summary?.nutritionSummary?.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };
  const consumed = summary?.nutritionSummary?.consumed || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, water: 0 };
  const workoutDetails = summary?.workoutDetails || { type: 'Rest', exerciseCount: 0, hasWorkout: false, isCompleted: false };
  const streak = summary?.streak || { current: 0, longest: 0 };

  // Compute Today's Fitness Score (0 - 100) dynamically from live data
  const fitnessScoreObj = useMemo(() => {
    const calScore = Math.min(30, Math.round((consumed.calories / (targets.calories || 2000)) * 30));
    const protScore = Math.min(30, Math.round((consumed.protein / (targets.protein || 120)) * 30));
    const waterScore = Math.min(20, Math.round((consumed.water / 3000) * 20));
    const workoutScore = workoutDetails.isCompleted ? 20 : (workoutDetails.hasWorkout ? 10 : 15);

    const total = Math.min(100, calScore + protScore + waterScore + workoutScore);

    let rating = 'Needs Attention';
    let color = 'text-rose-400';
    let advice = 'Log your meals and complete today’s workout to boost your daily score!';

    if (total >= 85) {
      rating = 'Excellent';
      color = 'text-emerald-400';
      advice = 'Outstanding performance! You are crushing your nutrition and workout targets today!';
    } else if (total >= 70) {
      rating = 'Good';
      color = 'text-gold';
      advice = 'Great consistency! You are well on your way to hitting all health goals today.';
    } else if (total >= 50) {
      rating = 'Average';
      color = 'text-amber-400';
      advice = 'Solid effort so far. Ensure you log your evening protein and stay hydrated.';
    }

    return { total, rating, color, advice, calScore, protScore, waterScore, workoutScore };
  }, [consumed.calories, consumed.protein, consumed.water, targets.calories, targets.protein, workoutDetails.isCompleted, workoutDetails.hasWorkout]);

  // Framer Motion variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.07 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    show: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { type: "spring", stiffness: 140, damping: 15 }
    }
  };

  return (
    <div className="space-y-8 relative">
      <style>{floatGlowStyle}</style>

      {/* Top Header & Customizer Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Fitness <span className="text-gold">Dashboard</span>
          </h2>
          <p className="text-snow-dim text-sm mt-0.5">
            Real-time command center for training, nutrition, and live biometric performance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowCustomizer(!showCustomizer)}
            className="flex items-center gap-2 bg-navy-light/60 hover:bg-navy-light border border-gold/20 text-snow text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg transition-colors cursor-pointer"
          >
            <Settings className="h-4 w-4 text-gold" />
            <span>Customize Dashboard</span>
          </motion.button>
        </div>
      </div>

      {/* Customizer Modal Dropdown */}
      <AnimatePresence>
        {showCustomizer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-panel p-6 rounded-2xl border border-gold/20 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gold/10 pb-3">
              <h3 className="font-extrabold text-snow text-sm uppercase tracking-wider flex items-center gap-2">
                <Settings className="h-4 w-4 text-gold" />
                <span>Dashboard Layout Customizer</span>
              </h3>
              <button onClick={() => setShowCustomizer(false)} className="text-snow-dim hover:text-snow">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-snow-dim">Toggle sections to show or hide them on your active dashboard view:</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[
                { key: 'hero', label: 'Hero Banner' },
                { key: 'score', label: 'Fitness Score' },
                { key: 'progress', label: 'Nutrition Rings' },
                { key: 'timeline', label: 'Daily Timeline' },
                { key: 'hydration', label: 'Hydration Tracker' },
                { key: 'recovery', label: 'Muscle Recovery' },
                { key: 'pbs', label: 'Personal Bests' },
                { key: 'analytics', label: 'Weekly Charts' },
                { key: 'insights', label: 'AI Insights' },
                { key: 'achievements', label: 'Achievements' },
                { key: 'workout', label: 'Today’s Workout' },
                { key: 'quickActions', label: 'Quick Actions' }
              ].map(w => (
                <button
                  key={w.key}
                  onClick={() => toggleWidget(w.key)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-all ${
                    widgetPrefs[w.key]
                      ? 'bg-gold/15 border-gold/40 text-gold'
                      : 'bg-navy-light/30 border-gold/10 text-snow-dim hover:text-snow'
                  }`}
                >
                  <span>{w.label}</span>
                  {widgetPrefs[w.key] ? <Eye className="h-3.5 w-3.5 text-gold" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-6">
          <div className="h-72 rounded-3xl skeleton-shimmer border border-gold/10" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-48 rounded-2xl skeleton-shimmer border border-gold/10" />
            <div className="h-48 rounded-2xl skeleton-shimmer border border-gold/10" />
            <div className="h-48 rounded-2xl skeleton-shimmer border border-gold/10" />
          </div>
        </div>
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-8">
          
          {/* Module 1: Time-Based Hero Banner */}
          {widgetPrefs.hero && (
            <motion.div
              variants={itemVariants}
              className="relative overflow-hidden rounded-3xl min-h-[300px] md:min-h-[280px] h-auto flex items-center p-5 sm:p-8 md:p-10 border border-gold/20 bg-navy shadow-2xl"
            >
              <HeroBackgroundRotator />

              {/* Left-side dark gradient overlay for text readability, letting 25% background photo show through on the left */}
              <div className="absolute inset-0 bg-gradient-to-r from-navy/75 via-navy/45 via-50% to-transparent z-10 pointer-events-none" />

              <div className="absolute right-8 top-1/2 w-80 h-80 bg-gold/10 rounded-full blur-[90px] pointer-events-none animate-float-glow z-10 hidden md:block" />

              <div className="relative z-20 w-full max-w-3xl space-y-3.5 sm:space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 bg-gold/15 border border-gold/30 text-gold text-xs font-extrabold px-3.5 py-1 rounded-full uppercase tracking-wider">
                    <timeInfo.icon className="h-4 w-4" />
                    <span>{timeInfo.badgeText}</span>
                  </div>
                  {streak.current > 0 && (
                    <div className="inline-flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                      <Flame className="h-4 w-4 text-amber-400 animate-pulse" />
                      <span>{streak.current} Day Streak</span>
                    </div>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-snow tracking-tight leading-tight">
                  {timeInfo.greeting}, <span className="text-gold">{profile.name || 'Athlete'}</span> 👋
                </h2>

                <p className="text-snow-dim text-xs md:text-sm leading-relaxed italic max-w-2xl">
                  "{motivationalQuote}"
                </p>

                <div className="pt-2 sm:pt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/workout-plan')}
                    className="bg-gold hover:bg-gold-hover text-navy text-xs font-extrabold py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <span>{workoutDetails.isCompleted ? 'View Workout Plan' : 'Continue Workout'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/meal-plan')}
                    className="bg-navy-light/50 hover:bg-navy-light border border-gold/20 text-snow text-xs font-bold py-2.5 sm:py-3 px-3.5 sm:px-5 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Utensils className="h-4 w-4 text-gold" />
                    <span>View Meal Plan</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/calculator')}
                    className="bg-navy-light/50 hover:bg-navy-light border border-gold/20 text-snow text-xs font-bold py-2.5 sm:py-3 px-3.5 sm:px-5 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Plus className="h-4 w-4 text-gold" />
                    <span>Track Calories</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* League & XP Progression Hub */}
          <motion.div variants={itemVariants} className="space-y-6">
            {/* Daily Challenge Card */}
            <motion.div
              variants={itemVariants}
              className="p-4 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-amber-500/10 dark:from-amber-500/10 dark:via-slate-900 dark:to-indigo-950/40 border border-amber-500/30 backdrop-blur-xl shadow-md dark:shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 sm:p-3 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 shrink-0">
                  <Zap className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                      Daily Challenge
                    </span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">+50 XP Bonus</span>
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Complete Today's Workout & Hydration Goal
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Log your scheduled workout and reach {targets.water || 3000}ml of water today.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center shrink-0 w-full sm:w-auto justify-end pt-1 sm:pt-0">
                {workoutDetails.isCompleted && consumed.water >= (targets.water || 3000) ? (
                  <div className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                    <CheckCircle2 size={16} /> Challenge Completed!
                  </div>
                ) : (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => navigate('/workout-plan')}
                      className={`flex-1 sm:flex-initial text-center px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm cursor-pointer ${workoutDetails.isCompleted ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'}`}
                    >
                      {workoutDetails.isCompleted ? '✓ Workout' : 'Log Workout'}
                    </button>
                    <button
                      onClick={() => navigate('/calculator')}
                      className={`flex-1 sm:flex-initial text-center px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm cursor-pointer ${consumed.water >= (targets.water || 3000) ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'}`}
                    >
                      {consumed.water >= (targets.water || 3000) ? '✓ Water' : 'Log Water'}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Demotion Alert Banner */}
            {leagueData.events.some(e => e.type === 'demotion') && (
              <DemotionBanner
                show={showDemotionBanner}
                newLeague={leagueData.status?.currentLeague}
                onClose={() => setShowDemotionBanner(false)}
              />
            )}

            {/* Main League Hero Card */}
            {leagueData.loading ? (
              <LeagueHeroSkeleton />
            ) : leagueData.error ? (
              <LeagueErrorState message={leagueData.error} onRetry={loadLeagueData} />
            ) : (
              <LeagueHeroCard
                status={leagueData.status}
                progress={leagueData.progress}
                season={leagueData.season}
                onOpenRoadmap={() => setShowRoadmapModal(true)}
              />
            )}

            {/* League Timelines & History Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Recent XP Activity & Promotion Events */}
              <div className="lg:col-span-7 space-y-6">
                {/* Collapsible Recent XP Activity Feed */}
                <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-xl overflow-hidden">
                  <div
                    onClick={() => setIsXpFeedOpen(!isXpFeedOpen)}
                    className="flex items-center justify-between cursor-pointer group select-none"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 group-hover:scale-105 transition-transform">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors">
                          Recent XP Feed
                        </h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {leagueData.transactions.length} transaction{leagueData.transactions.length !== 1 ? 's' : ''} logged
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400/90 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 hidden sm:inline-block">
                        {isXpFeedOpen ? 'Click to collapse' : 'Click to expand'}
                      </span>
                      <button
                        type="button"
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-all border border-slate-200 dark:border-slate-700/60 shadow-md cursor-pointer"
                        aria-label="Toggle Recent XP Feed"
                      >
                        {isXpFeedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isXpFeedOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0, marginTop: 0 }}
                        animate={{ height: 'auto', opacity: 1, marginTop: 16 }}
                        exit={{ height: 0, opacity: 0, marginTop: 0 }}
                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                        className="pt-4 border-t border-slate-200 dark:border-slate-800/80 overflow-hidden"
                      >
                        <LeagueTimeline type="transactions" items={leagueData.transactions} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-xl">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Award className="text-purple-500 dark:text-purple-400 h-4 w-4" />
                      <span>Promotion Milestones</span>
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Rank Events</span>
                  </div>
                  <LeagueTimeline type="promotions" items={leagueData.events.filter(e => e.type === 'promotion')} />
                </div>
              </div>

              {/* Right Column: Season Info & Yearly Season History */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-xl">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Trophy className="text-amber-500 dark:text-amber-400 h-4 w-4" />
                      <span>Season Info ({leagueData.season?.seasonYear || new Date().getFullYear()})</span>
                    </h4>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-extrabold text-xs">
                      {leagueData.season?.daysRemaining || 0} Days Left
                    </span>
                  </div>
                  <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Season Started:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{leagueData.season?.seasonStartedAt ? new Date(leagueData.season.seasonStartedAt).toLocaleDateString() : 'Jan 1'}</span>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Season Ending:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{leagueData.season?.seasonEndsAt ? new Date(leagueData.season.seasonEndsAt).toLocaleDateString() : 'Dec 31'}</span>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Current Season XP:</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">{leagueData.status?.currentXP || 0} XP</span>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Season High XP:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{leagueData.status?.highestXP || 0} XP</span>
                    </div>
                  </div>
                </div>

                <LeagueHistory history={leagueData.history} />
              </div>
            </div>
          </motion.div>

          {/* FULL WIDTH SECTION 1: Daily Progress Overview */}
          {widgetPrefs.progress && (
            <motion.div variants={itemVariants} className="glass-panel p-6 sm:p-8 rounded-3xl border border-gold/20 flex flex-col justify-between w-full shadow-2xl">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-6 pb-4 border-b border-gold/15">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gold/10 text-gold rounded-xl border border-gold/20 shadow-inner">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold uppercase tracking-wider text-snow">Daily Progress Overview</h3>
                    <p className="text-xs text-snow-dim font-medium">Real-time target tracking for calories, protein, carbs, fats, fiber, and hydration</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-navy font-extrabold bg-gold px-3.5 py-1.5 rounded-xl shadow-md">
                    Target: {targets.calories} kcal
                  </span>
                </div>
              </div>

              {/* 6 Circular Progress Rings (Spacious Full Width Grid) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 my-4 justify-items-center">
                <CircularProgressRing
                  value={consumed.calories}
                  max={targets.calories || 2000}
                  size={95}
                  strokeWidth={9}
                  color="#FBBF24"
                  label="Calories"
                  sublabel={`${consumed.calories} / ${targets.calories || 2000}`}
                  icon={Flame}
                />
                <CircularProgressRing
                  value={consumed.protein}
                  max={targets.protein || 120}
                  size={95}
                  strokeWidth={9}
                  color="#38BDF8"
                  label="Protein"
                  sublabel={`${consumed.protein} / ${targets.protein || 120}g`}
                  icon={ShieldCheck}
                />
                <CircularProgressRing
                  value={consumed.carbs}
                  max={targets.carbs || 220}
                  size={95}
                  strokeWidth={9}
                  color="#4ADE80"
                  label="Carbs"
                  sublabel={`${consumed.carbs} / ${targets.carbs || 220}g`}
                  icon={Activity}
                />
                <CircularProgressRing
                  value={consumed.fat}
                  max={targets.fat || 65}
                  size={95}
                  strokeWidth={9}
                  color="#F59E0B"
                  label="Fats"
                  sublabel={`${consumed.fat} / ${targets.fat || 65}g`}
                  icon={Zap}
                />
                <CircularProgressRing
                  value={consumed.fiber}
                  max={targets.fiber || 25}
                  size={95}
                  strokeWidth={9}
                  color="#A855F7"
                  label="Fiber"
                  sublabel={`${consumed.fiber} / ${targets.fiber || 25}g`}
                  icon={Sparkles}
                />
                <CircularProgressRing
                  value={consumed.water}
                  max={3000}
                  size={95}
                  strokeWidth={9}
                  color="#60A5FA"
                  label="Water"
                  sublabel={`${(consumed.water / 1000).toFixed(1)} / 3.0L`}
                  icon={Droplets}
                />
              </div>

              {/* Macro & Fiber Segmented Donut Bar */}
              <div className="mt-6 pt-5 border-t border-gold/15 space-y-2.5">
                <div className="flex flex-wrap justify-between text-xs font-bold text-snow-dim gap-2">
                  <span className="text-snow">Macro & Fiber Intake Breakdown</span>
                  <span className="text-gold font-extrabold">P: {consumed.protein}/{targets.protein}g | C: {consumed.carbs}/{targets.carbs}g | F: {consumed.fat}/{targets.fat}g | Fib: {consumed.fiber}/{targets.fiber}g</span>
                </div>
                <div className="h-3.5 w-full bg-navy-light/60 rounded-full overflow-hidden flex gap-1 p-0.5 border border-gold/10">
                  <div style={{ width: `${Math.min(100, (consumed.protein / (targets.protein || 1)) * 25)}%` }} className="bg-sky-400 h-full rounded-full transition-all duration-500" title="Protein" />
                  <div style={{ width: `${Math.min(100, (consumed.carbs / (targets.carbs || 1)) * 25)}%` }} className="bg-emerald-400 h-full rounded-full transition-all duration-500" title="Carbs" />
                  <div style={{ width: `${Math.min(100, (consumed.fat / (targets.fat || 1)) * 25)}%` }} className="bg-amber-500 h-full rounded-full transition-all duration-500" title="Fats" />
                  <div style={{ width: `${Math.min(100, (consumed.fiber / (targets.fiber || 1)) * 25)}%` }} className="bg-purple-500 h-full rounded-full transition-all duration-500" title="Fiber" />
                </div>
              </div>
            </motion.div>
          )}

          {/* FULL WIDTH SECTION 2: Weekly Performance Analytics (Directly Sequential) */}
          {widgetPrefs.analytics && (
            <motion.div variants={itemVariants} className="glass-panel p-6 sm:p-8 rounded-3xl border border-gold/20 flex flex-col justify-between w-full shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-gold/15">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gold/10 text-gold rounded-xl border border-gold/20 shadow-inner">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold uppercase tracking-wider text-snow">Weekly Performance Analytics</h3>
                    <p className="text-xs text-snow-dim font-medium">Click on any day bar to view detailed historical logs</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setActiveTab('nutrition')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      activeTab === 'nutrition' ? 'bg-gold text-navy shadow-md shadow-gold/20' : 'bg-navy-light/50 text-snow-dim hover:text-snow hover:bg-navy-light/80'
                    }`}
                  >
                    Nutrition Trend
                  </button>
                  <button
                    onClick={() => setActiveTab('macros')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      activeTab === 'macros' ? 'bg-gold text-navy shadow-md shadow-gold/20' : 'bg-navy-light/50 text-snow-dim hover:text-snow hover:bg-navy-light/80'
                    }`}
                  >
                    Macros History
                  </button>
                  <button
                    onClick={() => setActiveTab('weight')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      activeTab === 'weight' ? 'bg-gold text-navy shadow-md shadow-gold/20' : 'bg-navy-light/50 text-snow-dim hover:text-snow hover:bg-navy-light/80'
                    }`}
                  >
                    Weight Trajectory
                  </button>
                </div>
              </div>

              {/* Live SVG Dynamic Bar/Line Chart with expanded h-60 height */}
              <div className="h-60 w-full flex items-end justify-between gap-1 sm:gap-2 md:gap-3 pt-8 pb-3 px-1 sm:px-2 border-b border-gold/10 overflow-x-auto min-w-0">
                {(() => {
                  const historyLen = (summary?.nutritionHistory || []).length;
                  const effectiveDayIdx = selectedDayIndex !== null ? selectedDayIndex : (historyLen > 0 ? historyLen - 1 : 0);

                  if (activeTab === 'nutrition') {
                    return (summary?.nutritionHistory || []).map((nh, idx) => {
                      const maxCal = targets.calories || 2000;
                      const pct = Math.min(100, Math.max(10, Math.round((nh.calories / maxCal) * 100)));
                      const isSelected = idx === effectiveDayIdx;

                      return (
                        <div
                          key={nh.date || idx}
                          onClick={() => setSelectedDayIndex(idx)}
                          className={`flex-1 min-w-0 flex flex-col items-center gap-1.5 sm:gap-2 h-full justify-end group cursor-pointer p-1 sm:p-1.5 rounded-xl sm:rounded-2xl transition-all ${
                            isSelected ? 'bg-gold/15 ring-2 ring-gold/60' : 'hover:bg-navy-light/40'
                          }`}
                        >
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${pct}%` }}
                            transition={{ duration: 0.8, delay: idx * 0.05 }}
                            className={`w-full max-w-[40px] rounded-t-lg sm:rounded-t-xl transition-all ${
                              isSelected
                                ? 'bg-gradient-to-t from-gold/60 to-gold shadow-lg shadow-gold/30'
                                : 'bg-gradient-to-t from-gold/30 to-gold group-hover:from-gold/50 group-hover:to-gold-hover'
                            }`}
                          />
                          <span className={`text-[10px] sm:text-[11px] font-bold uppercase truncate max-w-full ${isSelected ? 'text-gold font-extrabold' : 'text-snow-dim'}`}>{nh.day}</span>
                        </div>
                      );
                    });
                  }

                  if (activeTab === 'macros') {
                    return (summary?.nutritionHistory || []).map((nh, idx) => {
                      const pTarget = targets.protein || 120;
                      const cTarget = targets.carbs || 250;
                      const fTarget = targets.fat || 65;
                      const fbTarget = targets.fiber || 25;
                      const wTarget = 3000; // ml

                      const pPct = Math.min(100, Math.max(8, Math.round((nh.protein / pTarget) * 100)));
                      const cPct = Math.min(100, Math.max(8, Math.round((nh.carbs / cTarget) * 100)));
                      const fPct = Math.min(100, Math.max(8, Math.round((nh.fat / fTarget) * 100)));
                      const fbPct = Math.min(100, Math.max(8, Math.round(((nh.fiber || 0) / fbTarget) * 100)));
                      const wPct = Math.min(100, Math.max(8, Math.round(((nh.water || 0) / wTarget) * 100)));

                      const isSelected = idx === effectiveDayIdx;

                      return (
                        <div
                          key={nh.date || idx}
                          onClick={() => setSelectedDayIndex(idx)}
                          className={`flex-1 min-w-0 flex flex-col items-center gap-1.5 sm:gap-2 h-full justify-end group relative cursor-pointer p-1 sm:p-1.5 rounded-xl sm:rounded-2xl transition-all ${
                            isSelected ? 'bg-gold/15 ring-2 ring-gold/60' : 'hover:bg-navy-light/40'
                          }`}
                        >
                          <div className="absolute -top-11 opacity-0 group-hover:opacity-100 transition-opacity bg-navy-card/95 border border-gold/20 text-[10px] font-bold text-snow px-2.5 py-1 rounded-lg shadow-xl pointer-events-none z-20 whitespace-nowrap hidden sm:block">
                            P: {nh.protein}g | C: {nh.carbs}g | F: {nh.fat}g | Fb: {nh.fiber || 0}g | H: {((nh.water || 0) / 1000).toFixed(1)}L
                          </div>
                          <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-full">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${pPct}%` }}
                              transition={{ duration: 0.8, delay: idx * 0.03 }}
                              className="w-1/5 max-w-[8px] rounded-t-sm bg-emerald-400 group-hover:brightness-125 transition-all"
                              title={`Protein: ${nh.protein}g`}
                            />
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${cPct}%` }}
                              transition={{ duration: 0.8, delay: idx * 0.03 + 0.01 }}
                              className="w-1/5 max-w-[8px] rounded-t-sm bg-amber-400 group-hover:brightness-125 transition-all"
                              title={`Carbs: ${nh.carbs}g`}
                            />
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${fPct}%` }}
                              transition={{ duration: 0.8, delay: idx * 0.03 + 0.02 }}
                              className="w-1/5 max-w-[8px] rounded-t-sm bg-rose-400 group-hover:brightness-125 transition-all"
                              title={`Fat: ${nh.fat}g`}
                            />
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${fbPct}%` }}
                              transition={{ duration: 0.8, delay: idx * 0.03 + 0.03 }}
                              className="w-1/5 max-w-[8px] rounded-t-sm bg-purple-400 group-hover:brightness-125 transition-all"
                              title={`Fiber: ${nh.fiber || 0}g`}
                            />
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${wPct}%` }}
                              transition={{ duration: 0.8, delay: idx * 0.03 + 0.04 }}
                              className="w-1/5 max-w-[8px] rounded-t-sm bg-sky-400 group-hover:brightness-125 transition-all"
                              title={`Hydration: ${((nh.water || 0) / 1000).toFixed(1)}L`}
                            />
                          </div>
                          <span className={`text-[10px] sm:text-[11px] font-bold uppercase truncate max-w-full ${isSelected ? 'text-gold font-extrabold' : 'text-snow-dim'}`}>{nh.day}</span>
                        </div>
                      );
                    });
                  }

                  // Weight Trajectory
                  const weightHist = summary?.weightTrajectory?.weightHistory || [];
                  if (weightHist.length === 0) {
                    return (
                      <div className="flex h-full w-full items-center justify-center text-xs text-snow-dim">
                        No weight logs recorded yet. Log your weight in Progress tab!
                      </div>
                    );
                  }

                  return weightHist.map((wh, idx) => {
                    const isSelected = idx === effectiveDayIdx;
                    return (
                      <div
                        key={wh.date || idx}
                        onClick={() => setSelectedDayIndex(idx)}
                        className={`flex-1 min-w-0 flex flex-col items-center gap-1.5 sm:gap-2 h-full justify-end group cursor-pointer p-1 sm:p-1.5 rounded-xl sm:rounded-2xl transition-all ${
                          isSelected ? 'bg-sky-500/15 ring-2 ring-sky-400/60' : 'hover:bg-navy-light/40'
                        }`}
                      >
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.min(100, Math.max(20, wh.weight * 1.2))}%` }}
                          transition={{ duration: 0.8, delay: idx * 0.05 }}
                          className={`w-full max-w-[40px] rounded-t-lg sm:rounded-t-xl transition-all ${
                            isSelected
                              ? 'bg-gradient-to-t from-sky-500/60 to-sky-400 shadow-lg shadow-sky-400/30'
                              : 'bg-gradient-to-t from-sky-500/30 to-sky-400 group-hover:from-sky-400'
                          }`}
                        />
                        <span className={`text-[10px] sm:text-[11px] font-bold uppercase truncate max-w-full ${isSelected ? 'text-sky-400 font-extrabold' : 'text-snow-dim'}`}>{wh.day}</span>
                      </div>
                    );
                  });
                })()}
              </div>

              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pt-4 text-xs font-semibold text-snow-dim">
                {(() => {
                  const history = summary?.nutritionHistory || [];
                  const historyLen = history.length;
                  const effectiveDayIdx = selectedDayIndex !== null ? selectedDayIndex : (historyLen > 0 ? historyLen - 1 : 0);
                  const selectedNutr = history[effectiveDayIdx] || null;

                  const weightHist = summary?.weightTrajectory?.weightHistory || [];
                  const selectedWeight = weightHist[effectiveDayIdx] || null;

                  const isToday = historyLen > 0 && effectiveDayIdx === historyLen - 1;

                  if (activeTab === 'nutrition') {
                    return (
                      <span className="text-snow">
                        {isToday
                          ? `Consumed Today: ${consumed.calories} kcal`
                          : `Consumed on ${selectedNutr?.day || ''} (${selectedNutr?.date || ''}): ${selectedNutr?.calories || 0} kcal`}
                      </span>
                    );
                  }

                  if (activeTab === 'macros') {
                    return (
                      <span className="text-snow">
                        {isToday
                          ? `Today: P: ${consumed.protein}g | C: ${consumed.carbs}g | F: ${consumed.fat}g | Fiber: ${consumed.fiber}g | Water: ${(consumed.water / 1000).toFixed(1)}L`
                          : `${selectedNutr?.day || ''} (${selectedNutr?.date || ''}): P: ${selectedNutr?.protein || 0}g | C: ${selectedNutr?.carbs || 0}g | F: ${selectedNutr?.fat || 0}g | Fiber: ${selectedNutr?.fiber || 0}g | Water: ${((selectedNutr?.water || 0) / 1000).toFixed(1)}L`}
                      </span>
                    );
                  }

                  const weightUnit = user?.profile?.weightUnit || (user?.profile?.unitSystem === 'imperial' ? 'lbs' : 'kg');
                  let formattedWeightChange = '0 kg';
                  if (summary?.weightTrajectory?.weightChangeText) {
                    const parsedNum = parseFloat(summary.weightTrajectory.weightChangeText);
                    if (!isNaN(parsedNum)) {
                      if (weightUnit === 'lbs') {
                        const lbsDiff = Number((parsedNum * 2.20462).toFixed(1));
                        formattedWeightChange = `${lbsDiff > 0 ? `+${lbsDiff}` : lbsDiff} lbs`;
                      } else {
                        formattedWeightChange = `${parsedNum > 0 ? `+${parsedNum}` : parsedNum} kg`;
                      }
                    } else {
                      formattedWeightChange = summary.weightTrajectory.weightChangeText;
                    }
                  } else {
                    formattedWeightChange = weightUnit === 'lbs' ? '0 lbs' : '0 kg';
                  }

                  return (
                    <span className="text-snow">
                      {isToday
                        ? `Weight Change: ${formattedWeightChange}`
                        : `${selectedWeight?.day || ''} Weight (${selectedWeight?.date || ''}): ${selectedWeight?.weight ? formatWeight(selectedWeight.weight, weightUnit) : 'Not Logged'}`}
                    </span>
                  );
                })()}
                {activeTab === 'macros' ? (
                  <div className="flex items-center gap-3 text-[11px] font-bold flex-wrap">
                    <span className="flex items-center gap-1.5 text-emerald-400"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-sm"></span> Protein</span>
                    <span className="flex items-center gap-1.5 text-amber-400"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-sm"></span> Carbs</span>
                    <span className="flex items-center gap-1.5 text-rose-400"><span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block shadow-sm"></span> Fat</span>
                    <span className="flex items-center gap-1.5 text-purple-400"><span className="w-2.5 h-2.5 rounded-full bg-purple-400 inline-block shadow-sm"></span> Fiber</span>
                    <span className="flex items-center gap-1.5 text-sky-400"><span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block shadow-sm"></span> Hydration</span>
                  </div>
                ) : (
                  <span className="text-gold font-bold">Goal Alignment: 100% Live</span>
                )}
              </div>
            </motion.div>
          )}

          {/* GRID ROW A: 3 Balanced Cards (Fitness Score, Personal Bests, Muscle Recovery) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Fitness Score Card */}
            {widgetPrefs.score && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-gold" />
                      <span>Today's Fitness Score</span>
                    </span>
                    <span className={`text-xs font-black px-2.5 py-1 rounded-full bg-gold/10 ${fitnessScoreObj.color}`}>
                      {fitnessScoreObj.rating}
                    </span>
                  </div>

                  <div className="flex items-center justify-center my-3">
                    <CircularProgressRing
                      value={fitnessScoreObj.total}
                      max={100}
                      size={120}
                      strokeWidth={11}
                      color="#FBBF24"
                      icon={Award}
                    />
                  </div>

                  <p className="text-xs text-snow-dim text-center mt-1 leading-relaxed">
                    {fitnessScoreObj.advice}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gold/10 text-center">
                  <div className="p-2 rounded-xl bg-navy-light/40">
                    <p className="text-[10px] text-snow-dim uppercase font-bold">Nutrition</p>
                    <p className="text-sm font-extrabold text-gold">{fitnessScoreObj.calScore + fitnessScoreObj.protScore} / 60</p>
                  </div>
                  <div className="p-2 rounded-xl bg-navy-light/40">
                    <p className="text-[10px] text-snow-dim uppercase font-bold">Activity</p>
                    <p className="text-sm font-extrabold text-gold">{fitnessScoreObj.waterScore + fitnessScoreObj.workoutScore} / 40</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Personal Bests Card */}
            {widgetPrefs.pbs && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2">
                  <Zap className="h-4 w-4 text-gold" />
                  <span>Personal Best Records</span>
                </h3>

                <div className="space-y-3">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-navy-light/40 border border-gold/10 flex items-center justify-between gap-2.5 sm:gap-3 min-w-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="p-2 bg-gold/10 text-gold rounded-lg shrink-0"><Flame className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-snow truncate">Longest Streak</p>
                        <p className="text-[10px] text-snow-dim truncate">Continuous Logging</p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-gold shrink-0 whitespace-nowrap text-right pl-2">
                      {summary?.personalBests?.longestStreak || '0 Days'}
                    </span>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-navy-light/40 border border-gold/10 flex items-center justify-between gap-2.5 sm:gap-3 min-w-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg shrink-0"><ShieldCheck className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-snow truncate">Peak Protein Intake</p>
                        <p className="text-[10px] text-snow-dim truncate">Single Day Record</p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-sky-400 shrink-0 whitespace-nowrap text-right pl-2">
                      {summary?.personalBests?.peakProtein || '0 g'}
                    </span>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-navy-light/40 border border-gold/10 flex items-center justify-between gap-2.5 sm:gap-3 min-w-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0"><Dumbbell className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-snow truncate">Workouts Finished</p>
                        <p className="text-[10px] text-snow-dim truncate">Total Lifetime Sessions</p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-emerald-400 shrink-0 whitespace-nowrap text-right pl-2">
                      {summary?.personalBests?.totalWorkouts || '0 Sessions'}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Muscle Recovery Status */}
            {widgetPrefs.recovery && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2">
                  <Activity className="h-4 w-4 text-gold" />
                  <span>Muscle Recovery Status</span>
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  {(summary?.muscleRecovery || [
                    { group: 'Chest', status: 'Ready' },
                    { group: 'Legs', status: 'Ready' },
                    { group: 'Shoulders', status: 'Ready' },
                    { group: 'Back', status: 'Ready' }
                  ]).map(m => (
                    <div key={m.group} className="p-2.5 rounded-xl bg-navy-light/40 border border-gold/5 flex items-center justify-between">
                      <span className="text-xs font-bold text-snow">{m.group}</span>
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                        m.status === 'Recovering' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* GRID ROW B: 3 Balanced Cards (Timeline, Hydration, AI Coach Insights) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Timeline */}
            {widgetPrefs.timeline && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gold" />
                  <span>Today's Journey Timeline</span>
                </h3>

                <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-gold/15">
                  {(summary?.timeline || [
                    { title: 'Breakfast Logged', status: 'completed', time: 'Morning' },
                    { title: 'Lunch Logged', status: 'pending', time: 'Midday' },
                    { title: 'Workout Session', status: 'pending', time: 'Afternoon' },
                    { title: 'Dinner Logged', status: 'pending', time: 'Evening' }
                  ]).map((t, idx) => (
                    <div key={idx} className="flex items-start gap-3 relative z-10">
                      <span className={`p-1 rounded-full ${t.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-navy-light/60 text-snow-dim'}`}>
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-snow">{t.title}</p>
                        <p className="text-[10px] text-snow-dim capitalize">{t.status} • {t.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Hydration Tracker */}
            {widgetPrefs.hydration && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2">
                      <Droplets className="h-4 w-4 text-sky-400" />
                      <span>Hydration Quick Log</span>
                    </span>
                    <span className="text-xs font-bold text-sky-400">{(consumed.water / 1000).toFixed(1)} / 3.0 L</span>
                  </div>

                  <div className="h-2.5 w-full bg-navy-light/60 rounded-full overflow-hidden my-3">
                    <div style={{ width: `${Math.min(100, (consumed.water / 3000) * 100)}%` }} className="h-full bg-sky-400 transition-all duration-500" />
                  </div>

                  <p className="text-xs text-snow-dim leading-relaxed">
                    Hydration maintains metabolic performance and speeds up recovery.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAddWater(250)}
                    className="py-2.5 px-3 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+250 ml</span>
                  </button>
                  <button
                    onClick={() => handleAddWater(500)}
                    className="py-2.5 px-3 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+500 ml</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* AI Insights */}
            {widgetPrefs.insights && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col space-y-4">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2 mb-3">
                    <BrainCircuit className="h-4 w-4 text-gold" />
                    <span>AI Coach Insights</span>
                  </h3>

                  <div className="p-4 rounded-xl bg-gold/10 border border-gold/20 space-y-2">
                    <p className="text-xs text-gold-hover font-semibold leading-relaxed">
                      "{summary?.aiInsightText || "Log your meals and water to generate personalized AI fitness recommendations!"}"
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => navigate('/coach')}
                  className="text-xs text-gold font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Ask AI Coach</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}
          </div>

          {/* GRID ROW C: 2 Balanced Cards (Achievements, Today's Workout Target) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Achievements */}
            {widgetPrefs.achievements && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2 mb-3">
                  <Trophy className="h-4 w-4 text-gold" />
                  <span>Achievements Gallery</span>
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  {(summary?.achievements || [
                    { title: 'First Step', icon: '🏆', unlocked: false, actionPath: '/calculator' },
                    { title: 'Protein Pro', icon: '💪', unlocked: false, actionPath: '/calculator' },
                    { title: '7-Day Streak', icon: '🔥', unlocked: false, actionPath: '/workout-plan' },
                    { title: 'Workout Hero', icon: '🏋️', unlocked: false, actionPath: '/workout-plan' },
                    { title: 'Hydration Pro', icon: '💧', unlocked: false, actionPath: '/water' },
                    { title: 'Master Athlete', icon: '🏅', unlocked: false, actionPath: '/workout-plan' }
                  ]).map(a => (
                    <motion.div
                      key={a.id || a.title}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedAchievement(a)}
                      className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        a.unlocked ? 'bg-gold/10 border-gold/30 text-snow shadow-lg shadow-gold/5' : 'bg-navy-light/20 border-gold/5 opacity-50 grayscale hover:opacity-75'
                      }`}
                    >
                      <span className="text-xl">{a.icon}</span>
                      <span className="text-[10px] font-bold truncate w-full">{a.title}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Today's Workout */}
            {widgetPrefs.workout && (
              <motion.div variants={itemVariants} className="glass-panel p-4 sm:p-6 rounded-2xl border border-gold/20 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim flex items-center gap-2 mb-3">
                    <Dumbbell className="h-4 w-4 text-gold" />
                    <span>Today's Workout Target</span>
                  </h3>

                  {workoutDetails.hasWorkout ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-base font-extrabold text-gold capitalize">{workoutDetails.type}</h4>
                        {workoutDetails.isCompleted && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            ✔ Completed
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-snow font-medium">
                        {workoutDetails.exerciseCount} Exercises Scheduled (~{workoutDetails.estimatedDuration} mins)
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <h4 className="text-base font-extrabold text-snow">Rest & Recovery Day</h4>
                      <p className="text-xs text-snow-dim leading-relaxed">
                        Rebuild muscles and focus on hydration today!
                      </p>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => navigate('/workout-plan')}
                  className="w-full mt-4 bg-gold hover:bg-gold-hover text-navy text-xs font-extrabold py-2.5 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{workoutDetails.isCompleted ? 'View Completed Log' : (workoutDetails.hasWorkout ? 'Start Workout' : 'View Plan')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </div>

          {/* Module 6: Smart Quick Actions Grid */}
          {widgetPrefs.quickActions && (
            <motion.div variants={itemVariants} className="space-y-4 pt-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-snow-dim px-1">
                Smart Quick Actions & Shortcuts
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: workoutDetails.isCompleted ? 'View Workout Plan' : 'Continue Workout', path: '/workout-plan', icon: Dumbbell, color: 'text-amber-400' },
                  { label: 'Generate Meal Plan', path: '/meal-plan', icon: Utensils, color: 'text-emerald-400' },
                  { label: 'Log Progress', path: '/progress', icon: TrendingUp, color: 'text-sky-400' },
                  { label: 'Ask AI Coach', path: '/coach', icon: BrainCircuit, color: 'text-gold' }
                ].map(action => (
                  <motion.button
                    key={action.label}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate(action.path)}
                    className="glass-panel p-4 rounded-xl border border-gold/15 flex items-center gap-3 hover:border-gold/30 transition-all cursor-pointer text-left"
                  >
                    <span className={`p-2 bg-navy-light/60 rounded-lg shrink-0 ${action.color}`}>
                      <action.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-snow">{action.label}</h4>
                      <p className="text-[10px] text-snow-dim">Quick Action</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Achievement Details Modal */}
          <AnimatePresence>
            {selectedAchievement && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedAchievement(null)}
                className="fixed inset-0 bg-navy/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  onClick={(e) => e.stopPropagation()}
                  className="glass-panel p-6 sm:p-8 rounded-3xl border border-gold/30 max-w-md w-full relative space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto overscroll-contain"
                >
                  <button
                    onClick={() => setSelectedAchievement(null)}
                    className="absolute top-4 right-4 p-2 text-snow-dim hover:text-snow rounded-full bg-navy-light/40 border border-gold/10"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  <div className="flex flex-col items-center text-center space-y-3 pt-2">
                    <span className="text-5xl p-4 rounded-2xl bg-gold/10 border border-gold/20 shadow-lg shadow-gold/10">
                      {selectedAchievement.icon}
                    </span>
                    <div>
                      <h3 className="text-2xl font-black text-snow">{selectedAchievement.title}</h3>
                      <p className="text-xs text-snow-dim font-medium mt-1">{selectedAchievement.desc}</p>
                    </div>

                    <span className={`text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider border ${
                      selectedAchievement.unlocked
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}>
                      {selectedAchievement.unlocked ? '🏆 Unlocked' : '🔒 Locked'}
                    </span>
                  </div>

                  {/* How to Unlock details */}
                  <div className="p-4 rounded-2xl bg-navy-light/50 border border-gold/15 space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-gold flex items-center gap-1.5">
                      <Trophy className="h-4 w-4" />
                      <span>How to Unlock</span>
                    </p>
                    <p className="text-xs text-snow leading-relaxed">
                      {selectedAchievement.howToGet || `Complete activities related to ${selectedAchievement.title} to unlock this badge.`}
                    </p>

                    {selectedAchievement.progressTarget && (
                      <div className="pt-2 space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-snow-dim">
                          <span>Current Progress</span>
                          <span>{selectedAchievement.progressCurrent} / {selectedAchievement.progressTarget}</span>
                        </div>
                        <div className="h-2 w-full bg-navy/60 rounded-full overflow-hidden">
                          <div
                            style={{
                              width: `${Math.min(100, (Number(selectedAchievement.progressCurrent) / Number(selectedAchievement.progressTarget)) * 100)}%`
                            }}
                            className="h-full bg-gold rounded-full transition-all duration-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      const path = getAchievementActionPath(selectedAchievement);
                      setSelectedAchievement(null);
                      navigate(path);
                    }}
                    className="w-full bg-gold hover:bg-gold-hover text-navy text-xs font-extrabold py-3 rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{selectedAchievement.unlocked ? 'Keep Going' : 'Work Towards Badge'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      )}
      {/* League & XP Modals */}
      <LeagueRoadmap
        isOpen={showRoadmapModal}
        onClose={() => setShowRoadmapModal(false)}
        currentXP={leagueData.status?.currentXP || 0}
        currentLeagueId={leagueData.status?.currentLeague?.id || 'rookie_1'}
      />

      <LeagueWelcomeModal
        isOpen={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
      />

      {promotionEventToCelebrate && (
        <PromotionModal
          isOpen={showPromotionModal}
          onClose={() => {
            if (promotionEventToCelebrate?._id) {
              localStorage.setItem(`maxxfit_celebrated_${promotionEventToCelebrate._id}`, 'true');
            }
            setShowPromotionModal(false);
          }}
          promotionEvent={promotionEventToCelebrate}
        />
      )}
    </div>
  );
};

export default Dashboard;
