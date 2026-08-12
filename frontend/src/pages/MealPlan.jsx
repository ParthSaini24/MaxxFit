import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Calendar,
  Plus,
  AlertCircle,
  Beef,
  Wheat,
  Droplet,
  RefreshCw,
  Check,
  Sparkles,
  UtensilsCrossed,
  ArrowRight,
  X,
  Clock,
  Apple
} from 'lucide-react';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import useBodyScrollLock from '../hooks/useBodyScrollLock';
import { formatServingDisplay, pluralizeUnit, formatQuantity } from '../utils/servingUtils';

// Bulletproof Food Image Component with 404 / Missing Error Fallback
function FoodImage({ src, alt, category }) {
  const [imgError, setImgError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const hasValidSrc = src && typeof src === 'string' && src.trim().length > 0;

  if (!hasValidSrc || imgError) {
    return (
      <div className="w-full h-44 bg-gradient-to-br from-navy-light/90 via-navy to-navy-light/70 flex flex-col items-center justify-center relative overflow-hidden group-hover:border-gold/30 transition-colors">
        {/* Subtle decorative background pattern */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fbbf24_1px,transparent_1px)] [background-size:12px_12px]" />
        <div className="relative z-10 p-3.5 rounded-full bg-navy/80 border border-gold/25 shadow-inner flex items-center justify-center text-gold">
          <UtensilsCrossed className="w-8 h-8 opacity-85" />
        </div>
        <span className="relative z-10 text-[11px] font-bold text-snow-dim/90 mt-2 tracking-wider uppercase">
          {category || 'Nutritional Food'}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-44 bg-navy-light/40 relative overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-light/60 animate-pulse">
          <UtensilsCrossed className="w-6 h-6 text-gold/30" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setImgError(true)}
        className={`w-full h-44 object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/30 to-transparent opacity-85" />
    </div>
  );
}

// Individual Food Card Redesign Component
function FoodCard({ item, isLogged, onSelectRecipe, onLogIndividualFood }) {
  if (!item || !item.food) return null;
  const qty = item.quantity;
  const f = item.food;

  const dietBadgeStyles = {
    vegan: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    veg: 'bg-green-500/15 text-green-300 border-green-500/30',
    eggetarian: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    'non-veg': 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  };

  const dietStyle = dietBadgeStyles[f.dietType?.toLowerCase()] || 'bg-gold/15 text-gold border-gold/30';

  return (
    <div
      onClick={() => onSelectRecipe(f)}
      className="group glass-panel rounded-2xl border border-gold/15 overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold/35 hover:shadow-xl hover:shadow-gold/5"
    >
      {/* Top Food Image or SVG Vector Placeholder Illustration */}
      <FoodImage src={f.imageUrl} alt={f.name} category={f.category} />

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          {/* Classification Badges */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            {f.category && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider bg-gold/10 text-gold border border-gold/20">
                {f.category}
              </span>
            )}
            {f.dietType && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border ${dietStyle}`}>
                {f.dietType}
              </span>
            )}
            {f.isHealthy && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
                <Check className="w-3 h-3 text-teal-400" />
                Healthy
              </span>
            )}
          </div>

          {/* Food Title */}
          <h4 className="font-bold text-snow text-base group-hover:text-gold transition-colors leading-snug">
            {f.name}
          </h4>

          {/* Serving Size */}
          <p className="text-[11px] text-snow-dim font-medium mt-1">
            Serving Size: <span className="text-snow font-semibold">{formatServingDisplay(f.servingSize, f.servingUnit, qty)}</span>{qty !== 1 ? ` (${formatQuantity(qty)}x standard)` : ''}
          </p>
        </div>

        {/* Macro Breakdown */}
        <div className="pt-3 border-t border-gold/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-snow-dim">Energy</span>
            <span className="text-sm font-black text-gold">{Math.round(f.calories * qty)} kcal</span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px] bg-navy-light/40 p-2 rounded-xl border border-gold/5">
            <div>
              <span className="block text-snow-dim font-semibold uppercase">Prot</span>
              <span className="block font-bold text-snow mt-0.5">{Math.round(f.protein * qty)}g</span>
            </div>
            <div>
              <span className="block text-snow-dim font-semibold uppercase">Carb</span>
              <span className="block font-bold text-snow mt-0.5">{Math.round(f.carbs * qty)}g</span>
            </div>
            <div>
              <span className="block text-snow-dim font-semibold uppercase">Fat</span>
              <span className="block font-bold text-snow mt-0.5">{Math.round(f.fat * qty)}g</span>
            </div>
            <div>
              <span className="block text-snow-dim font-semibold uppercase">Fib</span>
              <span className="block font-bold text-snow mt-0.5">{Math.round((f.fiber || 0) * qty)}g</span>
            </div>
          </div>

          {/* Log Individual Item Button / Logged Badge */}
          {isLogged ? (
            <div className="w-full mt-2 flex items-center justify-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 py-2 px-3 rounded-xl text-xs font-bold shadow-sm">
              <Check className="w-3.5 h-3.5" />
              <span>Logged ({Math.round(f.calories * qty)} kcal)</span>
            </div>
          ) : (
            onLogIndividualFood && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onLogIndividualFood(item);
                }}
                className="w-full mt-2 flex items-center justify-center gap-1.5 bg-navy-light/60 hover:bg-gold hover:text-navy text-snow text-xs font-bold py-2 px-3 rounded-xl border border-gold/15 transition-all shadow-sm hover:shadow-gold/10"
              >
                <Plus className="w-3.5 h-3.5 text-gold group-hover:text-navy" />
                <span>Log Item ({Math.round(f.calories * qty)} kcal)</span>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function MealPlan() {
  const { user } = useAuth();

  // Date state helper (YYYY-MM-DD local timezone)
  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const [selectedDate, setSelectedDate] = useState(getLocalDateString(new Date()));
  const [mealPlan, setMealPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loggedStatus, setLoggedStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    snacks: false
  });
  const [loggedFoodIds, setLoggedFoodIds] = useState(new Set());
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  useBodyScrollLock(Boolean(selectedRecipe));

  const targets = user?.metrics?.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

  // Fetch meal plan for selected date
  const fetchMealPlan = async (date) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    setLoggedStatus({ breakfast: false, lunch: false, dinner: false, snacks: false });
    setLoggedFoodIds(new Set());
    try {
      const [mpRes, logRes] = await Promise.allSettled([
        api.get(`/meal-plan?date=${date}`),
        api.get(`/calorie/log?date=${date}`)
      ]);

      let planData = null;
      if (mpRes.status === 'fulfilled' && mpRes.value.data.success) {
        planData = mpRes.value.data.mealPlan;
        setMealPlan(planData);
      }

      if (logRes.status === 'fulfilled' && logRes.value.data.success && logRes.value.data.log) {
        const loggedFoods = logRes.value.data.log.foods || [];
        const loggedIds = new Set(loggedFoods.map(item => (item.food?._id || item.food || '').toString()).filter(Boolean));
        setLoggedFoodIds(loggedIds);

        if (planData && planData.meals) {
          const newStatus = { breakfast: false, lunch: false, dinner: false, snacks: false };
          ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(slot => {
            const slotItems = planData.meals[slot] || [];
            if (slotItems.length > 0) {
              const allItemsLogged = slotItems.every(i => {
                const fid = (i.food?._id || i.food || i._id || '').toString();
                return loggedIds.has(fid);
              });
              if (allItemsLogged) newStatus[slot] = true;
            }
          });
          setLoggedStatus(newStatus);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load meal plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMealPlan(selectedDate);

    const handleMealLogged = (e) => {
      const { mealType } = e.detail || {};
      if (mealType) {
        setLoggedStatus(prev => ({ ...prev, [mealType]: true }));
      }
    };
    window.addEventListener('meal-logged', handleMealLogged);
    return () => {
      window.removeEventListener('meal-logged', handleMealLogged);
    };
  }, [selectedDate]);

  // Handle Meal Plan Regeneration
  const handleRegenerate = async () => {
    setRegenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    setLoggedStatus({ breakfast: false, lunch: false, dinner: false, snacks: false });
    setLoggedFoodIds(new Set());
    try {
      const res = await api.post('/meal-plan/regenerate', { date: selectedDate });
      if (res.data.success) {
        setMealPlan(res.data.mealPlan);
        setSuccessMsg('Successfully generated a new menu combination!');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to regenerate meal plan.');
    } finally {
      setRegenerating(false);
    }
  };

  // Log a specific meal slot to Calorie Counter Log (only once per day)
  const handleLogMeal = async (mealType) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (loggedStatus[mealType]) {
      setErrorMsg(`${mealType.charAt(0).toUpperCase() + mealType.slice(1)} has already been logged for today!`);
      return;
    }

    try {
      const res = await api.post('/meal-plan/log', {
        date: selectedDate,
        mealType
      });
      if (res.data.success) {
        setLoggedStatus(prev => ({ ...prev, [mealType]: true }));

        const slotItems = mealPlan?.meals?.[mealType] || [];
        const slotFoodIds = slotItems.map(i => (i.food?._id || i._id || '').toString()).filter(Boolean);
        setLoggedFoodIds(prev => new Set([...prev, ...slotFoodIds]));

        setSuccessMsg(`Successfully logged ${mealType} to today's Calorie Tracker!`);
        setTimeout(() => setSuccessMsg(''), 3500);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || `${mealType.charAt(0).toUpperCase() + mealType.slice(1)} has already been logged for today!`);
    }
  };

  // Log an individual food item (only once per day)
  const handleLogIndividualFood = async (item) => {
    const f = item.food || item;
    const qty = item.quantity || 1;
    const foodIdStr = (f._id || '').toString();

    setErrorMsg('');
    setSuccessMsg('');

    if (foodIdStr && loggedFoodIds.has(foodIdStr)) {
      setErrorMsg(`"${f.name}" is already logged to today's tracker!`);
      return;
    }

    try {
      const res = await api.post('/calorie/log', {
        date: selectedDate,
        foodId: f._id,
        quantity: qty
      });
      if (res.data.success) {
        if (foodIdStr) {
          setLoggedFoodIds(prev => new Set([...prev, foodIdStr]));
        }
        setSuccessMsg(`Successfully logged "${f.name}" (${Math.round((f.calories || 0) * qty)} kcal) to Calorie Counter!`);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || `Failed to log "${f.name}" to Calorie Counter.`);
    }
  };

  const getPercentage = (value, target) => {
    if (!target) return 0;
    return Math.min(Math.round((value / target) * 100), 100);
  };

  // Planned totals from generated plan
  const planned = mealPlan?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

  // Framer Motion variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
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
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Meal <span className="text-gold">Plan</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Review and regenerate your customized daily meal suggestions matching target calories and macros.
          </p>
        </div>

        {/* Date and Action Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gold pointer-events-none">
              <Calendar className="h-4 w-4" />
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="glass-input pl-9 pr-4 py-2 rounded-xl text-xs font-semibold text-snow focus:outline-none"
              max={getLocalDateString(new Date())}
            />
          </div>
          <button
            onClick={handleRegenerate}
            disabled={regenerating || loading}
            className="flex items-center gap-2 bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-gold/5 transition-colors disabled:opacity-55"
          >
            <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate Plan</span>
          </button>
        </div>
      </div>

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
          <BrandedLoader size="lg" message="Preparing your nutritional meal plan..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left/Middle Column - Meal Cards list */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 gap-6"
            >
              {/* Meal categories mapping */}
              {[
                { type: 'breakfast', label: 'Breakfast', emoji: '🍳', targetText: '25% of Target' },
                { type: 'lunch', label: 'Lunch', emoji: '🍲', targetText: '35% of Target' },
                { type: 'snacks', label: 'Snacks', emoji: '🍎', targetText: '15% of Target' },
                { type: 'dinner', label: 'Dinner', emoji: '🥗', targetText: '25% of Target' }
              ].map((mealDef) => {
                const items = mealPlan?.meals[mealDef.type] || [];
                const logged = loggedStatus[mealDef.type];

                return (
                  <motion.div
                    key={mealDef.type}
                    variants={cardVariants}
                    className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col gap-6 transition-all hover:border-gold/25"
                  >
                    {/* Header slot info */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gold/10 pb-4 gap-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-2 rounded-xl bg-navy-light/50 border border-gold/10">{mealDef.emoji}</span>
                        <div>
                          <h3 className="font-extrabold text-snow text-xl leading-tight">{mealDef.label}</h3>
                          <p className="text-[10px] text-snow-dim font-bold uppercase tracking-wider mt-0.5">
                            {mealDef.targetText}
                          </p>
                        </div>
                      </div>

                      {/* Action Panel to Log */}
                      <div className="shrink-0 flex items-center gap-3 self-end sm:self-auto">
                        {logged ? (
                          <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 py-2 px-4 rounded-xl text-xs font-bold shadow-md">
                            <Check className="h-4 w-4" />
                            <span>Logged</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleLogMeal(mealDef.type)}
                            disabled={items.length === 0}
                            className="flex items-center gap-1.5 bg-navy-light/45 hover:bg-navy-light/75 text-snow text-xs font-bold py-2.5 px-4 rounded-xl border border-gold/10 hover:border-gold/25 transition-all shadow-md disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5 text-gold" />
                            <span>Log to Tracker</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Food Items Grid: 2-column grid on desktop and tablet, 1-column on mobile */}
                    {items.length === 0 ? (
                      <p className="text-xs text-snow-dim italic py-2">No foods assigned to this slot.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {items.map((item, idx) => {
                          const isItemLogged = loggedStatus[mealDef.type] || (item.food?._id && loggedFoodIds.has(item.food._id));
                          return (
                            <FoodCard
                              key={idx}
                              item={item}
                              isLogged={isItemLogged}
                              onSelectRecipe={(f) => setSelectedRecipe({ ...f, _parentItem: item, _isLogged: isItemLogged })}
                              onLogIndividualFood={handleLogIndividualFood}
                            />
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          </div>

          {/* Right Column - running targets & stats comparison panel */}
          <div className="space-y-6 lg:sticky lg:top-0 lg:self-start">
            {/* Calories Summary Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col items-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim mb-4 block">Planned Calories Summary</span>

              <div className="relative h-40 w-40 flex items-center justify-center">
                <svg className="absolute transform -rotate-90" width="160" height="160">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    className="stroke-navy-light fill-transparent"
                    strokeWidth="10"
                  />
                  <motion.circle
                    cx="80"
                    cy="80"
                    r="70"
                    className="stroke-gold fill-transparent"
                    strokeWidth="10"
                    strokeDasharray={440}
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * getPercentage(planned.calories, targets.calories)) / 100 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="flex flex-col items-center justify-center text-center z-10">
                  <Flame className="h-5 w-5 text-gold mb-0.5" />
                  <span className="text-2xl font-black text-snow">{planned.calories}</span>
                  <span className="text-[10px] text-snow-dim uppercase font-semibold">/ {targets.calories} kcal</span>
                </div>
              </div>

              <div className="mt-4 w-full bg-navy-light/40 p-3 rounded-xl border border-gold/5 flex items-center justify-between text-xs">
                <span className="text-snow-dim font-medium">Target Match</span>
                <span className="font-bold text-gold">{getPercentage(planned.calories, targets.calories)}%</span>
              </div>
            </div>

            {/* Macros Comparison Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-4">
              <h3 className="text-sm font-bold text-snow tracking-wide uppercase border-b border-gold/10 pb-2 flex items-center gap-2">
                <Beef className="h-4 w-4 text-gold" />
                <span>Macro Target Distribution</span>
              </h3>

              {/* Protein Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-snow-dim font-medium flex items-center gap-1">
                    <Beef className="h-3.5 w-3.5 text-red-400" /> Protein
                  </span>
                  <span className="text-snow font-bold">
                    {planned.protein}g / <span className="text-snow-dim">{targets.protein}g</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-navy-light rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-red-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.protein, targets.protein)}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              {/* Carbs Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-snow-dim font-medium flex items-center gap-1">
                    <Wheat className="h-3.5 w-3.5 text-amber-400" /> Carbs
                  </span>
                  <span className="text-snow font-bold">
                    {planned.carbs}g / <span className="text-snow-dim">{targets.carbs}g</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-navy-light rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-amber-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.carbs, targets.carbs)}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              {/* Fat Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-snow-dim font-medium flex items-center gap-1">
                    <Droplet className="h-3.5 w-3.5 text-blue-400" /> Fat
                  </span>
                  <span className="text-snow font-bold">
                    {planned.fat}g / <span className="text-snow-dim">{targets.fat}g</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-navy-light rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-blue-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.fat, targets.fat)}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              {/* Fiber Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-snow-dim font-medium flex items-center gap-1">
                    <Apple className="h-3.5 w-3.5 text-emerald-400" /> Fiber
                  </span>
                  <span className="text-snow font-bold">
                    {planned.fiber || 0}g / <span className="text-snow-dim">{targets.fiber || 25}g</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-navy-light rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-emerald-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.fiber || 0, targets.fiber || 25)}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Tip Box */}
            <div className="glass-panel p-5 rounded-2xl border border-gold/15 bg-gradient-to-br from-gold/5 via-transparent to-transparent space-y-2">
              <div className="flex items-center gap-2 text-gold font-bold text-xs">
                <Sparkles className="h-4 w-4" />
                <span>Smart Meal Assembly</span>
              </div>
              <p className="text-xs text-snow-dim leading-relaxed">
                Click any food card to view its full recipe details, ingredients, and preparation steps. Log your meals to automatically update your daily calorie tracker!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Recipe / Food Modal */}
      <AnimatePresence>
        {selectedRecipe && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
            onClick={() => setSelectedRecipe(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto overscroll-contain rounded-3xl border border-gold/25 p-6 shadow-2xl space-y-6 relative"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-navy-light/60 text-snow-dim hover:text-gold hover:bg-navy-light transition-all border border-gold/10"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Modal Food Image Banner */}
              <div className="rounded-2xl overflow-hidden border border-gold/15">
                <FoodImage src={selectedRecipe.imageUrl} alt={selectedRecipe.name} category={selectedRecipe.category} />
              </div>

              {/* Title & Badges */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold/15 text-gold border border-gold/30">
                    {selectedRecipe.category || 'General'}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-light text-snow-dim border border-gold/10">
                    {selectedRecipe.dietType}
                  </span>
                  {selectedRecipe.isHealthy && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
                      <Check className="w-3 h-3 text-teal-400" /> Healthy
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-black text-snow">{selectedRecipe.name}</h3>
                {selectedRecipe.prepTime && (
                  <p className="text-xs text-gold flex items-center gap-1 font-semibold">
                    <Clock className="h-3.5 w-3.5" /> Prep Time: {selectedRecipe.prepTime}
                  </p>
                )}
              </div>

              {/* Nutrition Grid */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 bg-navy/40 p-4 rounded-xl border border-gold/10">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Calories</p>
                  <p className="text-lg font-black text-gold mt-1">{selectedRecipe.calories} kcal</p>
                  <p className="text-[10px] text-snow-dim mt-0.5">per standard serving</p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Protein</p>
                  <p className="text-lg font-black text-snow mt-1">{selectedRecipe.protein}g</p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Carbs</p>
                  <p className="text-lg font-black text-snow mt-1">{selectedRecipe.carbs}g</p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Fat</p>
                  <p className="text-lg font-black text-snow mt-1">{selectedRecipe.fat}g</p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Fiber</p>
                  <p className="text-lg font-black text-snow mt-1">{selectedRecipe.fiber || 0}g</p>
                </div>
              </div>

              {/* Servings Info */}
              <p className="text-xs text-snow-dim bg-navy-light/40 p-3 rounded-lg border border-gold/5">
                Standard Serving Size: <span className="text-snow font-bold">{selectedRecipe.servingSize} {pluralizeUnit(selectedRecipe.servingUnit, selectedRecipe.servingSize)}</span>
              </p>

              {/* Recipe Content */}
              {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 pt-2 border-t border-gold/10">
                  {/* Ingredients */}
                  <div className="md:col-span-2 space-y-3">
                    <h4 className="text-sm font-extrabold text-snow tracking-wider uppercase flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold"></span>
                      Ingredients
                    </h4>
                    <ul className="space-y-2 text-xs text-snow-dim list-disc pl-4">
                      {selectedRecipe.ingredients.map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Instructions */}
                  <div className="md:col-span-3 space-y-3">
                    <h4 className="text-sm font-extrabold text-snow tracking-wider uppercase flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold"></span>
                      Instructions
                    </h4>
                    <ol className="space-y-3 text-xs text-snow-dim list-decimal pl-4 leading-relaxed">
                      {selectedRecipe.instructions.map((step, i) => (
                        <li key={i} className="pl-1">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-gold/10 text-center py-4">
                  <p className="text-xs text-snow-dim italic">
                    This is a simple whole food ingredient and does not require complex preparation. Consume directly.
                  </p>
                </div>
              )}

              {/* Log Action inside Modal */}
              <div className="pt-4 border-t border-gold/15 flex justify-end">
                {selectedRecipe._isLogged || (selectedRecipe._id && loggedFoodIds.has(selectedRecipe._id)) ? (
                  <div className="w-full bg-green-500/10 border border-green-500/20 text-green-400 font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-sm">
                    <Check className="w-4 h-4" />
                    <span>Logged to Calorie Tracker</span>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      handleLogIndividualFood(selectedRecipe._parentItem || { food: selectedRecipe, quantity: 1 });
                      setSelectedRecipe(null);
                    }}
                    className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-gold/10"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Log "{selectedRecipe.name}" to Calorie Tracker ({Math.round(selectedRecipe.calories * (selectedRecipe._parentItem?.quantity || 1))} kcal)</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
