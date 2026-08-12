import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Search,
  Trash2,
  Plus,
  Apple,
  Calendar,
  Settings,
  X,
  AlertCircle,
  Beef,
  Wheat,
  Droplet,
  UtensilsCrossed,
  Clock,
  Check
} from 'lucide-react';
import api from '../services/api';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import BrandedLoader from '../components/BrandedLoader';
import useBodyScrollLock from '../hooks/useBodyScrollLock';
import {
  formatServingDisplay,
  getQuantityStep,
  validateAndNormalizeQuantity,
  formatQuantity,
  pluralizeUnit
} from '../utils/servingUtils';

const CalorieCalculator = () => {
  const { user } = useAuth();

  // Date State - Defaults to today in YYYY-MM-DD format (local timezone)
  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const [selectedDate, setSelectedDate] = useState(getLocalDateString(new Date()));
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [medicalWarning, setMedicalWarning] = useState('');

  // Search Foods State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const [selectedFoodModal, setSelectedFoodModal] = useState(null);

  // Custom Food Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customFoodForm, setCustomFoodForm] = useState({
    name: '',
    category: 'Grains',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
    servingSize: '100',
    servingUnit: 'g'
  });

  // Goals Override Modal State
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [goalsForm, setGoalsForm] = useState({
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: ''
  });

  useBodyScrollLock(showCustomModal || showGoalsModal || Boolean(selectedFoodModal));

  // Load Daily Log for Selected Date
  const fetchDailyLog = async (date) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/calorie/log?date=${date}`);
      if (res.data.success) {
        setLog(res.data.log);
        setGoalsForm({
          calories: res.data.log.goals.calories,
          protein: res.data.log.goals.protein,
          carbs: res.data.log.goals.carbs,
          fat: res.data.log.goals.fat,
          fiber: res.data.log.goals.fiber || 0
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load calorie log.');
    } finally {
      setLoading(false);
    }
  };

  const [historyLogs, setHistoryLogs] = useState([]);

  const fetch7DayHistory = async () => {
    try {
      const res = await api.get('/analytics?days=7');
      if (res.data.success) {
        setHistoryLogs(res.data.dailyLogs);
      }
    } catch (err) {
      console.error('Failed to load 7-day history:', err);
    }
  };

  useEffect(() => {
    fetchDailyLog(selectedDate);
    setMedicalWarning('');

    const handleMealLogged = () => {
      fetchDailyLog(selectedDate);
    };
    window.addEventListener('meal-logged', handleMealLogged);
    return () => {
      window.removeEventListener('meal-logged', handleMealLogged);
    };
  }, [selectedDate]);

  useEffect(() => {
    fetch7DayHistory();
  }, [log]);

  // Handle Search Input Change
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        setSearching(true);
        try {
          const res = await api.get(`/foods/search?q=${searchQuery}`);
          if (res.data.success) {
            setSearchResults(res.data.foods);
            setShowDropdown(true);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setSearching(false);
        }
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Add standard food to log
  const handleAddFood = async (food) => {
    try {
      const res = await api.post('/calorie/log', {
        date: selectedDate,
        foodId: food._id,
        quantity: 1
      });
      if (res.data.success) {
        setLog(res.data.log);
        setSearchQuery('');
        setShowDropdown(false);
        if (res.data.warnings && res.data.warnings.length > 0) {
          setMedicalWarning(res.data.warnings.join(', '));
        } else {
          setMedicalWarning('');
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to add food to log.');
    }
  };

  const debounceTimersRef = useRef({});

  // Cleanup debounce timers on unmount
  useEffect(() => {
    return () => {
      Object.values(debounceTimersRef.current).forEach(t => clearTimeout(t));
    };
  }, []);

  // Helper: recalculate totals locally for optimistic UI updates
  const recalculateLocalTotals = (foods) => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fiber = 0;
    foods.forEach((item) => {
      const q = Number(item.quantity) || 0;
      calories += Math.round((item.calories || 0) * q);
      protein += Math.round((item.protein || 0) * q);
      carbs += Math.round((item.carbs || 0) * q);
      fat += Math.round((item.fat || 0) * q);
      fiber += Math.round((item.fiber || 0) * q);
    });
    return { calories, protein, carbs, fat, fiber };
  };

  // Update Logged Item Quantity with immediate optimistic state update & debounced API sync
  const handleUpdateQuantity = (itemId, newQty) => {
    const itemObj = log?.foods?.find(f => f._id === itemId);
    const step = getQuantityStep(itemObj);
    const normalizedQty = validateAndNormalizeQuantity(newQty, step, 0.1);

    // 1. Immediate optimistic UI update
    setLog(prevLog => {
      if (!prevLog || !prevLog.foods) return prevLog;
      const updatedFoods = prevLog.foods.map(item => {
        if (item._id === itemId) {
          return { ...item, quantity: normalizedQty };
        }
        return item;
      });
      return {
        ...prevLog,
        foods: updatedFoods,
        totals: recalculateLocalTotals(updatedFoods)
      };
    });

    // 2. Clear pending timer for this item
    if (debounceTimersRef.current[itemId]) {
      clearTimeout(debounceTimersRef.current[itemId]);
    }

    // 3. Debounced API synchronization to prevent race conditions during rapid clicks
    debounceTimersRef.current[itemId] = setTimeout(async () => {
      try {
        const res = await api.put(`/calorie/log/item/${itemId}`, {
          date: selectedDate,
          quantity: normalizedQty
        });
        if (res.data.success && res.data.log) {
          setLog(res.data.log);
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Failed to update quantity.');
      } finally {
        delete debounceTimersRef.current[itemId];
      }
    }, 350);
  };

  // Remove Logged Item
  const handleRemoveItem = async (itemId) => {
    if (debounceTimersRef.current[itemId]) {
      clearTimeout(debounceTimersRef.current[itemId]);
      delete debounceTimersRef.current[itemId];
    }
    try {
      const res = await api.delete(`/calorie/log/item/${itemId}?date=${selectedDate}`);
      if (res.data.success) {
        setLog(res.data.log);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to remove item.');
    }
  };

  // Submit custom manual food logging
  const handleCustomFoodSubmit = async (e) => {
    e.preventDefault();
    try {
      // 1. Create the custom food in Food library
      const foodRes = await api.post('/foods/custom', customFoodForm);
      if (foodRes.data.success) {
        const food = foodRes.data.food;
        // 2. Add it to today's log
        const logRes = await api.post('/calorie/log', {
          date: selectedDate,
          foodId: food._id,
          quantity: 1
        });
        if (logRes.data.success) {
          setLog(logRes.data.log);
          setShowCustomModal(false);
          if (logRes.data.warnings && logRes.data.warnings.length > 0) {
            setMedicalWarning(logRes.data.warnings.join(', '));
          } else {
            setMedicalWarning('');
          }
          // Reset form
          setCustomFoodForm({
            name: '',
            category: 'Grains',
            calories: '',
            protein: '',
            carbs: '',
            fat: '',
            fiber: '',
            servingSize: '100',
            servingUnit: 'g'
          });
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to log custom food.');
    }
  };

  // Submit Goals Overrides
  const handleGoalsSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/calorie/log/goals', {
        date: selectedDate,
        ...goalsForm
      });
      if (res.data.success) {
        setLog(res.data.log);
        setShowGoalsModal(false);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to update goals.');
    }
  };

  const totals = log?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  const goals = log?.goals || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

  const miniChartData = historyLogs.map(l => {
    const d = new Date(l.date + 'T00:00:00');
    return {
      name: d.toLocaleDateString('en-US', { weekday: 'short' }),
      Calories: l.totals?.calories || 0,
      Target: l.goals?.calories || 2000
    };
  });

  // Calculate percentages (capped at 100)
  const getPercentage = (value, target) => {
    if (!target) return 0;
    return Math.min(Math.round((value / target) * 100), 100);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Calorie <span className="text-gold">Counter</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Log foods, monitor macro distributions, and match daily targets.
          </p>
        </div>

        {/* Date and Goals Buttons */}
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
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowGoalsModal(true)}
            className="flex items-center gap-2 bg-navy-light/45 hover:bg-navy-light/75 text-snow text-xs font-bold py-2.5 px-4 rounded-xl border border-gold/10 hover:border-gold/25 transition-all shadow-md"
          >
            <Settings className="h-4 w-4 text-gold" />
            <span>Override Goals</span>
          </motion.button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/40 border border-red-500/20 text-red-200 p-3 rounded-lg text-sm flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {medicalWarning && (
        <div className="bg-amber-950/40 border border-amber-500/25 text-amber-200 p-4 rounded-xl text-xs flex gap-3 relative">
          <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold block uppercase tracking-wider mb-1">Health Warning</span>
            <p className="leading-relaxed">{medicalWarning}</p>
          </div>
          <button
            onClick={() => setMedicalWarning('')}
            className="absolute top-3 right-3 text-amber-400/60 hover:text-amber-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <BrandedLoader size="lg" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Left - Search and Food Log list */}
          <div className="lg:col-span-2 space-y-6">

            {/* Search Food Bar */}
            <div className={`glass-panel p-4 sm:p-6 rounded-2xl border border-gold/15 relative ${showDropdown ? 'z-30' : 'z-10'}`} ref={searchRef}>
              <h3 className="text-md font-bold text-snow mb-3 sm:mb-4 flex items-center gap-2">
                <Search className="h-4 w-4 text-gold" />
                <span>Search Food Database</span>
              </h3>

              <div className="space-y-3">
                {/* Full-width Search Input */}
                <div className="relative w-full">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-snow-dim pointer-events-none">
                    <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full glass-input pl-10 sm:pl-11 pr-10 py-3 rounded-xl text-sm text-snow placeholder-snow-dim/60 focus:outline-none focus:border-gold/50 shadow-inner"
                    placeholder="Search e.g. Roti, Chicken Curry, Oats..."
                    onFocus={() => searchQuery.trim().length > 1 && setShowDropdown(true)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); setShowDropdown(false); }}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-snow-dim hover:text-snow cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}

                  {/* Autocomplete Dropdown List - Dynamic Light/Dark Mode Opaque Background */}
                  <AnimatePresence>
                    {showDropdown && (searchResults.length > 0 || searching) && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.98 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="absolute left-0 right-0 top-full bg-navy-card border border-gold/25 rounded-2xl mt-2 shadow-[0_20px_50px_rgba(0,0,0,0.3)] z-50 max-h-72 overflow-y-auto divide-y divide-gold/10 backdrop-blur-xl no-scrollbar"
                      >
                        {searching ? (
                          <div className="p-4 text-center text-xs text-snow-dim">Searching food database...</div>
                        ) : (
                          searchResults.map((food) => (
                            <motion.div
                              key={food._id}
                              whileHover={{ backgroundColor: "rgba(var(--color-accent), 0.08)" }}
                              onClick={() => handleAddFood(food)}
                              className="p-3 sm:p-3.5 hover:bg-gold/5 cursor-pointer transition-colors flex items-center justify-between gap-3 bg-navy-card"
                            >
                              {/* Left: Food Thumbnail & Info */}
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-navy-light border border-gold/20 shrink-0 flex items-center justify-center relative shadow-sm">
                                  {food.imageUrl ? (
                                    <img
                                      src={food.imageUrl}
                                      alt={food.name}
                                      className="w-full h-full object-cover"
                                      onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                  ) : (
                                    <UtensilsCrossed className="w-4 h-4 text-gold/60" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs sm:text-sm font-bold text-snow truncate">{food.name}</span>
                                    {food.isHealthy === false && (
                                      <span className="text-[8px] sm:text-[9px] bg-red-500/15 text-red-500 dark:text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded font-black tracking-wider uppercase shrink-0">
                                        Limit
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-snow-dim font-medium uppercase tracking-wider mt-0.5 truncate">
                                    {food.category} • {food.servingSize} {pluralizeUnit(food.servingUnit, food.servingSize)}
                                  </p>
                                  {/* Aligned Macro Badges */}
                                  <div className="flex items-center gap-1.5 mt-1 text-[10px] font-semibold flex-wrap">
                                    <span className="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                                      P: {food.protein}g
                                    </span>
                                    <span className="text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                      C: {food.carbs}g
                                    </span>
                                    <span className="text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">
                                      F: {food.fat}g
                                    </span>
                                    {food.fiber > 0 && (
                                      <span className="text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded hidden xs:inline-block">
                                        Fib: {food.fiber}g
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Right: Calories & Add Action */}
                              <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                                <div className="text-right">
                                  <span className="text-xs sm:text-sm font-bold text-gold block leading-tight">{food.calories}</span>
                                  <span className="text-[9px] sm:text-[10px] text-snow-dim uppercase tracking-wider block">kcal</span>
                                </div>
                                <span className="p-1.5 bg-gold/10 text-gold rounded-full border border-gold/20 hover:bg-gold hover:text-navy transition-all shrink-0">
                                  <Plus className="h-4 w-4" />
                                </span>
                              </div>
                            </motion.div>
                          ))
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Custom Food Option Under Full-Width Search */}
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs text-snow-dim">Can't find your food?</span>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowCustomModal(true)}
                    className="bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2 sm:py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-md shadow-gold/10 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Custom Food</span>
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Daily Log Table */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15">
              <h3 className="text-md font-bold text-snow mb-6 flex items-center gap-2">
                <Apple className="h-5 w-5 text-gold" />
                <span>Logged Items ({log?.foods?.length || 0})</span>
              </h3>

              {log?.foods?.length === 0 ? (
                <div className="py-12 text-center text-snow-dim text-sm space-y-2">
                  <p>Your log is empty for this date.</p>
                  <p className="text-xs">Search for foods above to add them to your log.</p>
                </div>
              ) : (
                <div className="divide-y divide-gold/5 max-h-[480px] overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {log?.foods?.map((item) => {
                      const q = Number(item.quantity) || 1;
                      const scaledCals = Math.round(item.calories * q);
                      const scaledProt = Math.round(item.protein * q);
                      const scaledCarbs = Math.round(item.carbs * q);
                      const scaledFat = Math.round(item.fat * q);
                      const scaledFiber = Math.round((item.fiber || 0) * q);

                      // Standard values & formatted actual logged amount
                      const stdUnit = item.food?.servingUnit || item.servingUnit || 'serving';
                      const stdSize = item.food?.servingSize || item.servingSize || 1;
                      const step = getQuantityStep(item);
                      const servingSubtitle = formatServingDisplay(stdSize, stdUnit, q);

                      return (
                        <motion.div
                          key={item._id}
                          layout
                          initial={{ opacity: 0, scale: 0.9, y: 20, height: 0 }}
                          animate={{ opacity: 1, scale: 1, y: 0, height: 'auto' }}
                          exit={{ opacity: 0, scale: 0.9, y: -20, height: 0 }}
                          transition={{ type: "spring", stiffness: 200, damping: 20 }}
                          className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
                        >
                          <div
                            onClick={() => setSelectedFoodModal({ ...(item.food || {}), ...item, quantity: item.quantity })}
                            className="flex items-center gap-3.5 min-w-0 cursor-pointer group/item hover:opacity-90 transition-all"
                            title="Click to view food details"
                          >
                            {/* Logged Item Image Thumbnail */}
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-navy-light/60 border border-gold/20 shrink-0 flex items-center justify-center relative shadow-sm group-hover/item:border-gold/50 group-hover/item:scale-105 transition-all">
                              {item.food?.imageUrl || item.imageUrl ? (
                                <img
                                  src={item.food?.imageUrl || item.imageUrl}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => { e.target.style.display = 'none'; }}
                                />
                              ) : (
                                <UtensilsCrossed className="w-5 h-5 text-gold/60" />
                              )}
                            </div>

                            <div className="space-y-1 min-w-0">
                              <h4 className="text-sm font-bold text-snow truncate group-hover/item:text-gold transition-colors flex items-center gap-1.5">
                                <span>{item.name}</span>
                              </h4>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-snow-dim items-center">
                                <span className="font-semibold text-snow/90 transition-all duration-200">{servingSubtitle}</span>
                                <span>•</span>
                                <span>P: {scaledProt}g</span>
                                <span>C: {scaledCarbs}g</span>
                                <span>F: {scaledFat}g</span>
                                <span>Fib: {scaledFiber}g</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-auto">
                            {/* Quantity Selector */}
                            <div className="flex items-center gap-1.5 bg-navy-light/40 p-1 rounded-xl border border-gold/10">
                              <motion.button
                                whileTap={{ scale: 0.88 }}
                                onClick={() => {
                                  const nextQty = Number(Math.max(step, Math.round(Number((q - step) + 'e2')) + 'e-2'));
                                  handleUpdateQuantity(item._id, nextQty);
                                }}
                                className="w-6 h-6 rounded-lg bg-navy-light hover:bg-navy-light/80 text-snow text-xs font-black flex items-center justify-center border border-gold/10 hover:border-gold/30 cursor-pointer transition-colors"
                                title={`Decrease by ${step}`}
                              >
                                -
                              </motion.button>
                              <input
                                type="number"
                                step={step}
                                min={step === 1 ? '1' : '0.1'}
                                value={item.quantity}
                                onChange={(e) => handleUpdateQuantity(item._id, e.target.value)}
                                onBlur={(e) => handleUpdateQuantity(item._id, e.target.value)}
                                className="w-14 py-1 text-center bg-navy border border-gold/20 text-snow text-xs font-bold rounded-lg focus:outline-none focus:border-gold/60 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <motion.button
                                whileTap={{ scale: 0.88 }}
                                onClick={() => {
                                  const nextQty = Number(Math.round(Number((q + step) + 'e2')) + 'e-2');
                                  handleUpdateQuantity(item._id, nextQty);
                                }}
                                className="w-6 h-6 rounded-lg bg-navy-light hover:bg-navy-light/80 text-snow text-xs font-black flex items-center justify-center border border-gold/10 hover:border-gold/30 cursor-pointer transition-colors"
                                title={`Increase by ${step}`}
                              >
                                +
                              </motion.button>
                            </div>

                            <div className="text-right min-w-[70px]">
                              <p className="text-sm font-bold text-gold">{scaledCals} kcal</p>
                            </div>

                            <button
                              onClick={() => handleRemoveItem(item._id)}
                              className="p-2 text-red-400/70 hover:text-red-400 hover:bg-red-950/20 rounded-lg transition-colors shrink-0 cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

          </div>

          {/* Goals and Progress Metrics sidebar */}
          <div className="space-y-6">

            {/* Calories Progress Ring card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col items-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim mb-6 self-start">Calorie Budget</span>

              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* SVG Progress Ring */}
                <svg className="w-full h-full transform -rotate-90">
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
                    animate={{ strokeDashoffset: 440 - (440 * getPercentage(totals.calories, goals.calories)) / 100 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-snow">{totals.calories}</span>
                  <span className="text-[10px] text-snow-dim font-bold uppercase tracking-wider">/ {goals.calories} kcal</span>
                </div>
              </div>

              <div className="mt-6 space-y-1">
                <h4 className="text-md font-bold text-snow">
                  {goals.calories - totals.calories >= 0
                    ? `${goals.calories - totals.calories} kcal remaining`
                    : `${Math.abs(goals.calories - totals.calories)} kcal over budget`
                  }
                </h4>
                <p className="text-xs text-snow-dim">
                  {getPercentage(totals.calories, goals.calories)}% of daily calorie limit consumed
                </p>
              </div>

              <div className="w-full border-t border-gold/10 mt-6 pt-4 text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-snow-dim block mb-3">Last 7 Days Intake</span>
                {miniChartData.length === 0 ? (
                  <span className="text-[10px] text-snow-dim italic">No history logged yet</span>
                ) : (
                  <div className="h-16 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={miniChartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                        <XAxis
                          dataKey="name"
                          stroke="rgba(var(--color-snow-dim), 0.4)"
                          tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 8 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'rgb(var(--color-navy-card))',
                            borderColor: 'var(--border-color)',
                            borderRadius: '8px',
                            fontSize: '9px',
                            color: 'rgb(var(--color-snow))',
                            padding: '4px 8px'
                          }}
                          itemStyle={{ color: 'rgb(var(--color-accent))' }}
                          labelStyle={{ display: 'none' }}
                          cursor={{ fill: 'rgba(var(--color-accent), 0.05)' }}
                        />
                        <Bar dataKey="Calories" fill="rgb(var(--color-accent))" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Macros Progress Bar card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block">Macronutrient Distributions</span>

              {/* Protein Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Beef className="h-3.5 w-3.5 text-red-400" /> Protein</span>
                  <span className="text-snow font-bold">{totals.protein}g / <span className="text-snow-dim">{goals.protein}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-red-400 rounded-full shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.protein, goals.protein)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Carbs Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Wheat className="h-3.5 w-3.5 text-amber-400" /> Carbs</span>
                  <span className="text-snow font-bold">{totals.carbs}g / <span className="text-snow-dim">{goals.carbs}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-amber-400 rounded-full shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.carbs, goals.carbs)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fats Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Droplet className="h-3.5 w-3.5 text-blue-400" /> Fats</span>
                  <span className="text-snow font-bold">{totals.fat}g / <span className="text-snow-dim">{goals.fat}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-blue-400 rounded-full shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.fat, goals.fat)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fiber Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Apple className="h-3.5 w-3.5 text-emerald-400" /> Fiber</span>
                  <span className="text-snow font-bold">{totals.fiber}g / <span className="text-snow-dim">{goals.fiber}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-emerald-400 rounded-full shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.fiber, goals.fiber)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Custom Food Creation Modal */}
      <AnimatePresence>
        {showCustomModal && (
          <div className="fixed inset-0 bg-navy/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md glass-panel p-6 rounded-2xl relative border border-gold/25 max-h-[90vh] overflow-y-auto overscroll-contain"
            >
              <button
                onClick={() => setShowCustomModal(false)}
                className="absolute top-4 right-4 text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-snow mb-4">Create & Log Custom Food</h3>

              <form onSubmit={handleCustomFoodSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Food Name</label>
                  <input
                    type="text"
                    required
                    value={customFoodForm.name}
                    onChange={(e) => setCustomFoodForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                    placeholder="e.g. Oats with Dry Fruits"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Category</label>
                    <select
                      value={customFoodForm.category}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, category: e.target.value }))}
                      className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                    >
                      <option value="Grains">Grains</option>
                      <option value="Protein">Protein</option>
                      <option value="Lentils">Lentils</option>
                      <option value="Vegetables">Vegetables</option>
                      <option value="Dairy">Dairy</option>
                      <option value="Breakfast">Breakfast</option>
                      <option value="Fruits">Fruits</option>
                      <option value="Snacks">Snacks</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      required
                      value={customFoodForm.calories}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, calories: e.target.value }))}
                      className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="e.g. 240"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[9px] font-semibold uppercase tracking-wider text-snow-dim mb-1">Protein (g)</label>
                    <input
                      type="number"
                      value={customFoodForm.protein}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, protein: e.target.value }))}
                      className="w-full glass-input px-2 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="g"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase tracking-wider text-snow-dim mb-1">Carbs (g)</label>
                    <input
                      type="number"
                      value={customFoodForm.carbs}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, carbs: e.target.value }))}
                      className="w-full glass-input px-2 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="g"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase tracking-wider text-snow-dim mb-1">Fat (g)</label>
                    <input
                      type="number"
                      value={customFoodForm.fat}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, fat: e.target.value }))}
                      className="w-full glass-input px-2 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="g"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase tracking-wider text-snow-dim mb-1">Fiber (g)</label>
                    <input
                      type="number"
                      value={customFoodForm.fiber}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, fiber: e.target.value }))}
                      className="w-full glass-input px-2 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="g"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Serving Size</label>
                    <input
                      type="number"
                      value={customFoodForm.servingSize}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, servingSize: e.target.value }))}
                      className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Serving Unit</label>
                    <input
                      type="text"
                      value={customFoodForm.servingUnit}
                      onChange={(e) => setCustomFoodForm(p => ({ ...p, servingUnit: e.target.value }))}
                      className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                      placeholder="g, scoop, piece"
                    />
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 rounded-lg text-sm mt-4 shadow-lg shadow-gold/10"
                >
                  Create & Log Food
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Daily Goals Override Modal */}
      <AnimatePresence>
        {showGoalsModal && (
          <div className="fixed inset-0 bg-navy/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm glass-panel p-6 rounded-2xl relative border border-gold/25 max-h-[90vh] overflow-y-auto overscroll-contain"
            >
              <button
                onClick={() => setShowGoalsModal(false)}
                className="absolute top-4 right-4 text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-snow mb-4">Override Daily Targets</h3>

              <form onSubmit={handleGoalsSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    required
                    value={goalsForm.calories}
                    onChange={(e) => setGoalsForm(p => ({ ...p, calories: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Protein (g)</label>
                  <input
                    type="number"
                    required
                    value={goalsForm.protein}
                    onChange={(e) => setGoalsForm(p => ({ ...p, protein: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    required
                    value={goalsForm.carbs}
                    onChange={(e) => setGoalsForm(p => ({ ...p, carbs: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Fats (g)</label>
                  <input
                    type="number"
                    required
                    value={goalsForm.fat}
                    onChange={(e) => setGoalsForm(p => ({ ...p, fat: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Fiber (g)</label>
                  <input
                    type="number"
                    required
                    value={goalsForm.fiber}
                    onChange={(e) => setGoalsForm(p => ({ ...p, fiber: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 rounded-lg text-sm mt-4 shadow-lg shadow-gold/10"
                >
                  Save Goals Override
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Food Details Popup Modal */}
      <AnimatePresence>
        {selectedFoodModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
            onClick={() => setSelectedFoodModal(null)}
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
                onClick={() => setSelectedFoodModal(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-navy-light/60 text-snow-dim hover:text-gold hover:bg-navy-light transition-all border border-gold/10 z-10"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Modal Banner Image */}
              <div className="rounded-2xl overflow-hidden border border-gold/15 h-52 bg-navy-light/40 relative">
                {selectedFoodModal.imageUrl || selectedFoodModal.food?.imageUrl ? (
                  <img
                    src={selectedFoodModal.imageUrl || selectedFoodModal.food?.imageUrl}
                    alt={selectedFoodModal.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gold bg-gradient-to-br from-navy-light via-navy to-navy-light">
                    <UtensilsCrossed className="w-12 h-12 opacity-80 mb-2" />
                    <span className="text-xs font-bold text-snow-dim tracking-wider uppercase">
                      {selectedFoodModal.category || selectedFoodModal.food?.category || 'Nutritional Food'}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/30 to-transparent pointer-events-none" />
              </div>

              {/* Title & Badges */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold/15 text-gold border border-gold/30">
                    {selectedFoodModal.category || selectedFoodModal.food?.category || 'General'}
                  </span>
                  {(selectedFoodModal.dietType || selectedFoodModal.food?.dietType) && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-light text-snow-dim border border-gold/10">
                      {selectedFoodModal.dietType || selectedFoodModal.food?.dietType}
                    </span>
                  )}
                  {(selectedFoodModal.isHealthy ?? selectedFoodModal.food?.isHealthy) && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
                      <Check className="w-3 h-3 text-teal-400" /> Healthy Choice
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-black text-snow">{selectedFoodModal.name}</h3>
                {(selectedFoodModal.prepTime || selectedFoodModal.food?.prepTime) && (
                  <p className="text-xs text-gold flex items-center gap-1 font-semibold">
                    <Clock className="h-3.5 w-3.5" /> Prep Time: {selectedFoodModal.prepTime || selectedFoodModal.food?.prepTime}
                  </p>
                )}
              </div>

              {/* Nutrition Grid */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 bg-navy/40 p-4 rounded-xl border border-gold/10">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Calories</p>
                  <p className="text-lg font-black text-gold mt-1">
                    {Math.round((selectedFoodModal.calories || 0) * (selectedFoodModal.quantity || 1))} kcal
                  </p>
                  <p className="text-[10px] text-snow-dim mt-0.5">
                    {selectedFoodModal.quantity && selectedFoodModal.quantity !== 1
                      ? `(${formatQuantity(selectedFoodModal.quantity)}x logged)`
                      : 'per serving'}
                  </p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Protein</p>
                  <p className="text-lg font-black text-snow mt-1">
                    {Math.round((selectedFoodModal.protein || 0) * (selectedFoodModal.quantity || 1))}g
                  </p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Carbs</p>
                  <p className="text-lg font-black text-snow mt-1">
                    {Math.round((selectedFoodModal.carbs || 0) * (selectedFoodModal.quantity || 1))}g
                  </p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Fat</p>
                  <p className="text-lg font-black text-snow mt-1">
                    {Math.round((selectedFoodModal.fat || 0) * (selectedFoodModal.quantity || 1))}g
                  </p>
                </div>
                <div className="text-center border-l border-gold/10">
                  <p className="text-[10px] font-bold text-snow-dim uppercase tracking-wider">Fiber</p>
                  <p className="text-lg font-black text-snow mt-1">
                    {Math.round((selectedFoodModal.fiber || 0) * (selectedFoodModal.quantity || 1))}g
                  </p>
                </div>
              </div>

              {/* Serving Size Info */}
              {(() => {
                const modalStdUnit = selectedFoodModal.food?.servingUnit || selectedFoodModal.servingUnit || 'g';
                const modalStdSize = selectedFoodModal.food?.servingSize || selectedFoodModal.servingSize || 100;
                const modalQty = selectedFoodModal.quantity;
                return (
                  <div className="text-xs text-snow-dim bg-navy-light/40 p-3 rounded-lg border border-gold/5 flex flex-wrap items-center justify-between gap-2">
                    <p>
                      Standard Serving Size:{' '}
                      <span className="text-snow font-bold">
                        {modalStdSize} {pluralizeUnit(modalStdUnit, modalStdSize)}
                      </span>
                    </p>
                    {modalQty && modalQty !== 1 && (
                      <p className="text-gold font-semibold">
                        Logged Total: <span className="font-bold">{formatServingDisplay(modalStdSize, modalStdUnit, modalQty)}</span>
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Ingredients & Instructions if present */}
              {((selectedFoodModal.ingredients || selectedFoodModal.food?.ingredients)?.length > 0) ? (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 pt-2 border-t border-gold/10">
                  {/* Ingredients */}
                  <div className="md:col-span-2 space-y-3">
                    <h4 className="text-sm font-extrabold text-snow tracking-wider uppercase flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold"></span>
                      Ingredients
                    </h4>
                    <ul className="space-y-2 text-xs text-snow-dim list-disc pl-4">
                      {(selectedFoodModal.ingredients || selectedFoodModal.food?.ingredients || []).map((ing, i) => (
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
                      {(selectedFoodModal.instructions || selectedFoodModal.food?.instructions || []).map((step, i) => (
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
                    Whole food item — no complex recipe preparation steps required.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CalorieCalculator;
