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
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const targets = user?.metrics?.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

  // Fetch meal plan for selected date
  const fetchMealPlan = async (date) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    setLoggedStatus({ breakfast: false, lunch: false, dinner: false, snacks: false });
    try {
      const res = await api.get(`/meal-plan?date=${date}`);
      if (res.data.success) {
        setMealPlan(res.data.mealPlan);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to load meal plan.');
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

  // Log a specific meal slot to Calorie Counter Log
  const handleLogMeal = async (mealType) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/meal-plan/log', {
        date: selectedDate,
        mealType
      });
      if (res.data.success) {
        setLoggedStatus(prev => ({ ...prev, [mealType]: true }));
        setSuccessMsg(`Successfully logged ${mealType} items to Calorie Counter!`);
        // Dismiss success message after 3 seconds
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || `Failed to log ${mealType} to Calorie Counter.`);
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
    hidden: { opacity: 0, scale: 0.9, y: 25, rotate: -1 },
    show: { 
      opacity: 1, 
      scale: 1, 
      y: 0, 
      rotate: 0, 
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
          <BrandedLoader size="lg" />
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
                { type: 'dinner', label: 'Dinner', emoji: '🥗', targetText: '25% of Target' },
                { type: 'snacks', label: 'Snacks', emoji: '🍎', targetText: '15% of Target' }
              ].map((mealDef) => {
                const items = mealPlan?.meals[mealDef.type] || [];
                const logged = loggedStatus[mealDef.type];

                return (
                  <motion.div
                    key={mealDef.type}
                    variants={cardVariants}
                    whileHover={{ scale: 1.02 }}
                    className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col md:flex-row md:items-start justify-between gap-6 transition-all hover:border-gold/25"
                  >
                    <div className="space-y-4 flex-1">
                      {/* Header slot info */}
                      <div className="flex items-center justify-between border-b border-gold/5 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{mealDef.emoji}</span>
                          <div>
                            <h3 className="font-bold text-snow text-lg leading-tight">{mealDef.label}</h3>
                            <p className="text-[10px] text-snow-dim font-bold uppercase tracking-wider mt-0.5">
                              {mealDef.targetText}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Food Items List */}
                      {items.length === 0 ? (
                        <p className="text-xs text-snow-dim italic">No foods assigned to this slot.</p>
                      ) : (
                        <div className="space-y-4">
                          {items.map((item, idx) => {
                            if (!item.food) return null;
                            const qty = item.quantity;
                            const f = item.food;
                            return (
                              <div key={idx} className="flex justify-between items-start text-sm">
                                <div className="space-y-0.5">
                                  <p
                                    onClick={() => setSelectedRecipe(f)}
                                    className="font-semibold text-snow hover:text-gold cursor-pointer transition-colors"
                                  >
                                    {f.name}
                                  </p>
                                  <p className="text-[11px] text-snow-dim">
                                    Serving Size: {Math.round(f.servingSize * qty)} {f.servingUnit} ({qty}x standard)
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-gold">{Math.round(f.calories * qty)} kcal</p>
                                  <p className="text-[11px] text-snow-dim">
                                    P: {Math.round(f.protein * qty)}g • C: {Math.round(f.carbs * qty)}g • F: {Math.round(f.fat * qty)}g • Fib: {Math.round((f.fiber || 0) * qty)}g
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Action Panel to Log */}
                    <div className="shrink-0 flex md:flex-col justify-end items-center gap-3">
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
                  </motion.div>
                );
              })}
            </motion.div>
          </div>

          {/* Right Column - running targets & stats comparison panel */}
          <div className="space-y-6">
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
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-snow">{planned.calories}</span>
                  <span className="text-[10px] text-snow-dim font-bold uppercase tracking-wider">/ {targets.calories} kcal</span>
                </div>
              </div>

              <div className="mt-6 space-y-1.5">
                <h4 className="text-md font-bold text-snow">
                  {targets.calories - planned.calories >= 0
                    ? `${targets.calories - planned.calories} kcal remaining`
                    : `${Math.abs(targets.calories - planned.calories)} kcal over budget`
                  }
                </h4>
                <p className="text-xs text-snow-dim">
                  Plan matches {getPercentage(planned.calories, targets.calories)}% of daily calorie targets.
                </p>
              </div>
            </div>

            {/* Macros Comparison Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block">Planned Macros Distribution</span>

              {/* Protein Comparison */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Beef className="h-3.5 w-3.5 text-gold" /> Protein</span>
                  <span className="text-snow-dim">{planned.protein}g / <span className="text-gold">{targets.protein}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.protein, targets.protein)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Carbs Comparison */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Wheat className="h-3.5 w-3.5 text-gold" /> Carbs</span>
                  <span className="text-snow-dim">{planned.carbs}g / <span className="text-gold">{targets.carbs}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.carbs, targets.carbs)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fats Comparison */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Droplet className="h-3.5 w-3.5 text-gold" /> Fats</span>
                  <span className="text-snow-dim">{planned.fat}g / <span className="text-gold">{targets.fat}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.fat, targets.fat)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fiber Comparison */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Apple className="h-3.5 w-3.5 text-gold" /> Fiber</span>
                  <span className="text-snow-dim">{planned.fiber}g / <span className="text-gold">{targets.fiber}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(planned.fiber, targets.fiber)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

            </div>

            {/* Diet Info Reference panel */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 text-xs text-snow-dim space-y-2">
              <div className="flex items-center gap-2 text-snow font-bold mb-2">
                <UtensilsCrossed className="h-4 w-4 text-gold" />
                <span>Diet Preferences Used</span>
              </div>
              <p>
                Suggestions are automatically filtered by your profile's diet preference: <span className="text-gold capitalize font-bold">{user?.profile?.dietPreference || 'veg'}</span>.
              </p>
              <p className="text-[11px] leading-relaxed">
                If you wish to change your diet setting (e.g. from vegetarian to non-veg or vegan), you can adjust it anytime in your Profile.
              </p>
            </div>

          </div>
        </div>
      )}

      {/* Recipe Card Modal */}
      <AnimatePresence>
        {selectedRecipe && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-md">
            {/* Backdrop click to close */}
            <div className="absolute inset-0" onClick={() => setSelectedRecipe(null)}></div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-navy-light/95 border border-gold/20 p-6 md:p-8 rounded-2xl shadow-2xl overflow-y-auto max-h-[85vh] z-10 glass-panel"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-4 right-4 p-2 text-snow-dim hover:text-snow hover:bg-navy/40 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="space-y-6">
                {/* Header */}
                <div>
                  <span className="text-[10px] bg-gold/10 text-gold border border-gold/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    {selectedRecipe.category}
                  </span>
                  <h3 className="text-2xl font-black text-snow mt-2">{selectedRecipe.name}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-snow-dim mt-2 font-medium">
                    <span>Diet: <span className="text-gold capitalize">{selectedRecipe.dietType}</span></span>
                    {selectedRecipe.prepTime && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-gold" />
                        {selectedRecipe.prepTime}
                      </span>
                    )}
                    {selectedRecipe.servings && (
                      <span>Servings: <span className="text-gold">{selectedRecipe.servings}</span></span>
                    )}
                  </div>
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
                  Standard Serving Size: <span className="text-snow font-bold">{selectedRecipe.servingSize} {selectedRecipe.servingUnit}</span>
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
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
