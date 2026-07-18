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
  Droplet
} from 'lucide-react';
import api from '../services/api';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import BrandedLoader from '../components/BrandedLoader';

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

  // Update Logged Item Quantity
  const handleUpdateQuantity = async (itemId, newQty) => {
    if (newQty <= 0) return;
    try {
      const res = await api.put(`/calorie/log/item/${itemId}`, {
        date: selectedDate,
        quantity: Number(newQty)
      });
      if (res.data.success) {
        setLog(res.data.log);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to update quantity.');
    }
  };

  // Remove Logged Item
  const handleRemoveItem = async (itemId) => {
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
            <div className={`glass-panel p-6 rounded-2xl border border-gold/15 relative ${showDropdown ? 'z-30' : 'z-10'}`} ref={searchRef}>
              <h3 className="text-md font-bold text-snow mb-4 flex items-center gap-2">
                <Search className="h-4 w-4 text-gold" />
                <span>Search Food Database</span>
              </h3>

              <div className="flex gap-3">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                    <Search className="h-5 w-5" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full glass-input pl-10 pr-4 py-3 rounded-xl text-sm text-snow focus:outline-none"
                    placeholder="Search e.g. Roti, Chicken Curry, Oats..."
                    onFocus={() => searchQuery.trim().length > 1 && setShowDropdown(true)}
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowCustomModal(true)}
                  className="bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-3 px-5 rounded-xl flex items-center gap-2 shadow-lg shadow-gold/5 shrink-0 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Custom Food</span>
                </motion.button>
              </div>

              {/* Autocomplete Dropdown List */}
              <AnimatePresence>
                {showDropdown && (searchResults.length > 0 || searching) && (
                  <motion.div
                    initial={{ opacity: 0, y: -15, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20 }}
                    className="absolute inset-x-6 top-[108px] bg-navy-light/95 border border-gold/20 rounded-xl mt-1 shadow-2xl z-40 max-h-60 overflow-y-auto divide-y divide-gold/5 backdrop-blur-lg"
                  >
                    {searching ? (
                      <div className="p-4 text-center text-xs text-snow-dim">Searching...</div>
                    ) : (
                      searchResults.map((food) => (
                        <motion.div
                          key={food._id}
                          whileHover={{ x: 6, backgroundColor: "rgba(var(--color-navy-card), 0.5)" }}
                          onClick={() => handleAddFood(food)}
                          className="flex items-center justify-between p-3.5 border-b border-gold/5 last:border-b-0 cursor-pointer transition-colors"
                        >
                          <div>
                            <p className="text-sm font-bold text-snow flex items-center gap-2">
                              <span>{food.name}</span>
                              {food.isHealthy === false && (
                                <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded font-black tracking-wider uppercase shrink-0">
                                  Limit/Avoid
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-snow-dim font-medium uppercase tracking-wider mt-0.5">
                              {food.category} • {food.servingSize} {food.servingUnit} serving
                            </p>
                          </div>
                          <div className="text-right flex items-center gap-4">
                            <div>
                              <p className="text-sm font-bold text-gold">{food.calories} kcal</p>
                              <p className="text-[10px] text-snow-dim">P: {food.protein}g • C: {food.carbs}g • F: {food.fat}g • Fib: {food.fiber || 0}g</p>
                            </div>
                            <span className="p-1 bg-gold/10 text-gold rounded-full border border-gold/10 hover:bg-gold hover:text-navy transition-all shrink-0">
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
                      const scaledCals = Math.round(item.calories * item.quantity);
                      const scaledProt = Math.round(item.protein * item.quantity);
                      const scaledCarbs = Math.round(item.carbs * item.quantity);
                      const scaledFat = Math.round(item.fat * item.quantity);
                      const scaledFiber = Math.round((item.fiber || 0) * item.quantity);

                      // Standard values
                      const stdUnit = item.food?.servingUnit || 'g';
                      const stdSize = item.food?.servingSize || 100;
                      const logSize = Math.round(stdSize * item.quantity);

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
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-snow">{item.name}</h4>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-snow-dim">
                              <span>{logSize} {stdUnit}</span>
                              <span>•</span>
                              <span>P: {scaledProt}g</span>
                              <span>C: {scaledCarbs}g</span>
                              <span>F: {scaledFat}g</span>
                              <span>Fib: {scaledFiber}g</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-auto">
                            {/* Quantity Selector */}
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleUpdateQuantity(item._id, item.quantity - 0.25)}
                                className="w-6 h-6 rounded bg-navy-light hover:bg-navy-light/80 text-snow text-xs font-black flex items-center justify-center border border-gold/10"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                step="0.25"
                                min="0.1"
                                value={item.quantity}
                                onChange={(e) => handleUpdateQuantity(item._id, e.target.value)}
                                className="w-12 py-1 text-center bg-navy border border-gold/20 text-snow text-xs font-bold rounded focus:outline-none"
                              />
                              <button
                                onClick={() => handleUpdateQuantity(item._id, item.quantity + 0.25)}
                                className="w-6 h-6 rounded bg-navy-light hover:bg-navy-light/80 text-snow text-xs font-black flex items-center justify-center border border-gold/10"
                              >
                                +
                              </button>
                            </div>

                            <div className="text-right min-w-[70px]">
                              <p className="text-sm font-bold text-gold">{scaledCals} kcal</p>
                            </div>

                            <button
                              onClick={() => handleRemoveItem(item._id)}
                              className="p-2 text-red-400/70 hover:text-red-400 hover:bg-red-950/20 rounded-lg transition-colors shrink-0"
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
                  <span className="flex items-center gap-1.5 text-snow"><Beef className="h-3.5 w-3.5 text-gold" /> Protein</span>
                  <span className="text-snow-dim">{totals.protein}g / <span className="text-gold">{goals.protein}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.protein, goals.protein)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Carbs Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Wheat className="h-3.5 w-3.5 text-gold" /> Carbs</span>
                  <span className="text-snow-dim">{totals.carbs}g / <span className="text-gold">{goals.carbs}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.carbs, goals.carbs)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fats Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Droplet className="h-3.5 w-3.5 text-gold" /> Fats</span>
                  <span className="text-snow-dim">{totals.fat}g / <span className="text-gold">{goals.fat}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
                    initial={{ width: 0 }}
                    animate={{ width: `${getPercentage(totals.fat, goals.fat)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Fiber Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-snow"><Apple className="h-3.5 w-3.5 text-gold" /> Fiber</span>
                  <span className="text-snow-dim">{totals.fiber}g / <span className="text-gold">{goals.fiber}g</span></span>
                </div>
                <div className="h-2 bg-navy-light rounded-full overflow-hidden border border-gold/5">
                  <motion.div
                    className="h-full bg-gold shadow-lg"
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
              className="w-full max-w-md glass-panel p-6 rounded-2xl relative border border-gold/25"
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
              className="w-full max-w-sm glass-panel p-6 rounded-2xl relative border border-gold/25"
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
    </div>
  );
};

export default CalorieCalculator;
