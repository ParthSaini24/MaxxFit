import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Droplet,
  Plus,
  Trash2,
  Calendar,
  Settings,
  X,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import { useAuth } from '../context/AuthContext';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

export default function WaterIntake() {
  const { user } = useAuth();

  const isSupplementAdjustmentActive =
    user?.profile?.includeSupplements !== false &&
    (user?.profile?.waterGoalOverride === undefined || user?.profile?.waterGoalOverride === null);

  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const todayString = getLocalDateString(new Date());

  const [selectedDate, setSelectedDate] = useState(todayString);
  const [logs, setLogs] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [waterGoal, setWaterGoal] = useState(3000);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals & Inputs
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [tempGoal, setTempGoal] = useState(3000);
  const [customAmount, setCustomAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useBodyScrollLock(showGoalModal);

  // Fetch Water Logs on date change or load
  const fetchWaterLogs = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/water?date=${selectedDate}`);
      if (res.data.success) {
        setLogs(res.data.logs || []);
        setTotalAmount(res.data.totalAmount || 0);
        setWaterGoal(res.data.waterGoal || 3000);
        setTempGoal(res.data.waterGoal || 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to load water intake logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWaterLogs();

    const handleWaterLogged = () => {
      fetchWaterLogs();
    };
    window.addEventListener('water-logged', handleWaterLogged);
    return () => {
      window.removeEventListener('water-logged', handleWaterLogged);
    };
  }, [selectedDate]);

  // Log water increments (+100ml, +250ml, etc.)
  const handleQuickAdd = async (amount) => {
    setErrorMsg('');
    try {
      const res = await api.post('/water', {
        amount,
        date: selectedDate
      });
      if (res.data.success) {
        fetchWaterLogs();
        setSuccessMsg(`Added ${amount}ml of water!`);
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to log water.');
    }
  };

  // Log custom amount
  const handleCustomAddSubmit = async (e) => {
    e.preventDefault();
    const amountVal = parseInt(customAmount);
    if (!amountVal || amountVal <= 0) {
      setErrorMsg('Please enter a valid positive water amount.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/water', {
        amount: amountVal,
        date: selectedDate
      });
      if (res.data.success) {
        setCustomAmount('');
        fetchWaterLogs();
        setSuccessMsg(`Logged ${amountVal}ml of water successfully!`);
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to log water.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Log entry
  const handleDeleteLog = async (id) => {
    setErrorMsg('');
    try {
      const res = await api.delete(`/water/${id}`);
      if (res.data.success) {
        fetchWaterLogs();
        setSuccessMsg('Water log entry removed.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to delete log entry.');
    }
  };

  // Update Daily Goal
  const handleUpdateGoal = async (e) => {
    e.preventDefault();
    const goalVal = parseInt(tempGoal);
    if (!goalVal || goalVal < 500) {
      setErrorMsg('Goal must be at least 500ml.');
      return;
    }

    setErrorMsg('');
    try {
      const res = await api.put('/water/goal', {
        waterGoal: goalVal
      });
      if (res.data.success) {
        setWaterGoal(res.data.waterGoal);
        setShowGoalModal(false);
        setSuccessMsg('Daily water intake goal updated.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to update goal.');
    }
  };

  // Percent calculation
  const percent = Math.min(Math.round((totalAmount / waterGoal) * 100), 100);

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Water <span className="text-gold">Intake</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Track daily hydration, log water logs, and set optimal hydration target limits.
          </p>
        </div>

        {/* Date Selector and Goal Action */}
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
              max={todayString}
            />
          </div>
          <button
            onClick={() => setShowGoalModal(true)}
            className="flex items-center gap-2 bg-navy-light/45 hover:bg-navy-light/75 text-snow text-xs font-bold py-2.5 px-4 rounded-xl border border-gold/10 hover:border-gold/25 transition-all shadow-md"
          >
            <Settings className="h-4 w-4 text-gold" />
            <span>Override Goal</span>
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
          {/* Left Column: Logging & Presets */}
          <div className="lg:col-span-2 space-y-6">

            {/* Quick Logging presets */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-5">
              <h3 className="text-md font-bold text-snow flex items-center gap-2">
                <Plus className="h-4 w-4 text-gold" />
                <span>Quick Log Preset Amounts</span>
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <motion.button
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleQuickAdd(100)}
                  className="bg-navy-light/35 hover:bg-navy-light/75 border border-gold/10 hover:border-gold/25 text-snow py-4 px-3 rounded-xl flex flex-col items-center justify-center transition-all group"
                >
                  <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg group-hover:scale-105 transition-transform mb-2">
                    <Droplet className="h-5 w-5 fill-sky-500/20" />
                  </span>
                  <span className="text-xs font-bold text-snow">+100 ml</span>
                  <span className="text-[10px] text-snow-dim mt-0.5">Sip</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleQuickAdd(250)}
                  className="bg-navy-light/35 hover:bg-navy-light/75 border border-gold/10 hover:border-gold/25 text-snow py-4 px-3 rounded-xl flex flex-col items-center justify-center transition-all group"
                >
                  <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg group-hover:scale-105 transition-transform mb-2">
                    <Droplet className="h-5 w-5 fill-sky-500/40" />
                  </span>
                  <span className="text-xs font-bold text-snow">+250 ml</span>
                  <span className="text-[10px] text-snow-dim mt-0.5">Glass</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleQuickAdd(500)}
                  className="bg-navy-light/35 hover:bg-navy-light/75 border border-gold/10 hover:border-gold/25 text-snow py-4 px-3 rounded-xl flex flex-col items-center justify-center transition-all group"
                >
                  <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg group-hover:scale-105 transition-transform mb-2">
                    <Droplet className="h-5 w-5 fill-sky-500/60" />
                  </span>
                  <span className="text-xs font-bold text-snow">+500 ml</span>
                  <span className="text-[10px] text-snow-dim mt-0.5">Bottle</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleQuickAdd(1000)}
                  className="bg-navy-light/35 hover:bg-navy-light/75 border border-gold/10 hover:border-gold/25 text-snow py-4 px-3 rounded-xl flex flex-col items-center justify-center transition-all group"
                >
                  <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg group-hover:scale-105 transition-transform mb-2">
                    <Droplet className="h-5 w-5 fill-sky-500/80" />
                  </span>
                  <span className="text-xs font-bold text-snow">+1000 ml</span>
                  <span className="text-[10px] text-snow-dim mt-0.5">1 Liter flask</span>
                </motion.button>
              </div>
            </div>

            {/* Custom Input */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15">
              <h3 className="text-md font-bold text-snow mb-4 flex items-center gap-2">
                <Settings className="h-4 w-4 text-gold" />
                <span>Log Custom Volume</span>
              </h3>

              <form onSubmit={handleCustomAddSubmit} className="flex gap-3">
                <input
                  type="number"
                  placeholder="Enter custom volume in ml..."
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="flex-1 glass-input px-4 py-3 rounded-xl text-xs text-snow focus:outline-none"
                  min="10"
                  max="5000"
                  required
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-3 px-5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-gold/5 shrink-0 transition-colors"
                >
                  {submitting ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Log Water</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Logs List Table */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
                Daily Intake Logs History
              </span>

              {logs.length === 0 ? (
                <p className="text-xs text-snow-dim italic text-center py-6">
                  No water intake logged for this date. Hydrate yourself and start logging!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gold/10 text-snow-dim font-bold">
                        <th className="pb-3 pr-2">Logged At</th>
                        <th className="pb-3 pr-2">Volume</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gold/5">
                      <AnimatePresence initial={false}>
                        {logs.map((log) => {
                          const timeStr = new Date(log.timestamp).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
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
                                <span className="text-sky-400"><Droplet className="h-3.5 w-3.5 fill-sky-400/20" /></span>
                                <span>{timeStr}</span>
                              </td>
                              <td className="py-4 pr-2 text-snow font-bold">
                                {log.amount} ml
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

          {/* Right Column: Visual Goal Circle */}
          <div className="space-y-6">

            {/* Water Target Ring Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col items-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim mb-6 self-start">Hydration Target</span>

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
                    stroke="#0ea5e9" // sky-500 blue
                    className="fill-transparent"
                    strokeWidth="10"
                    strokeDasharray={440}
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * percent) / 100 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-snow">{totalAmount}</span>
                  <span className="text-[10px] text-snow-dim font-bold uppercase tracking-wider">/ {waterGoal} ml</span>
                </div>
              </div>

              <div className="mt-6 space-y-1">
                <h4 className="text-md font-bold text-snow">
                  {waterGoal - totalAmount >= 0
                    ? `${waterGoal - totalAmount} ml remaining`
                    : `${Math.abs(waterGoal - totalAmount)} ml over goal`
                  }
                </h4>
                <p className="text-xs text-snow-dim">
                  {percent}% of daily hydration target consumed
                </p>
                {isSupplementAdjustmentActive && (
                  <p className="text-[10px] text-gold font-medium mt-2">
                    * includes +500ml for supplement intake
                  </p>
                )}
              </div>
            </div>

            {/* Simple Tips card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 text-xs text-snow-dim leading-relaxed space-y-2.5">
              <h4 className="font-bold text-snow flex items-center gap-1.5 mb-1 text-sky-400">
                <Droplet className="h-4 w-4 fill-sky-400/20" />
                <span>Hydration Guideline</span>
              </h4>
              <p>Drinking enough water is critical for metabolic efficiency, protein synthesis, muscle recovery, and energy levels.</p>
              <p className="text-gold font-semibold">• Set targets higher on intense workout days (+500ml per hour of exercise).</p>
              <p className="text-gold font-semibold">• Drinking water before meals can improve satiety and support fat loss.</p>
            </div>

          </div>
        </div>
      )}

      {/* Target Goal Modal Override */}
      <AnimatePresence>
        {showGoalModal && (
          <div className="fixed inset-0 bg-navy/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md glass-panel p-6 rounded-2xl relative border border-gold/25 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain"
            >
              <button
                onClick={() => setShowGoalModal(false)}
                className="absolute top-4 right-4 text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-snow">Configure Daily Water Goal</h3>
              <p className="text-xs text-snow-dim">Adjust your custom daily fluid volume targets to match your climate and training intensity levels.</p>

              <form onSubmit={handleUpdateGoal} className="space-y-4 pt-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">Water Goal (ml)</label>
                  <input
                    type="number"
                    value={tempGoal}
                    onChange={(e) => setTempGoal(e.target.value)}
                    className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs"
                    min="500"
                    max="10000"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowGoalModal(false)}
                    className="px-4 py-2 bg-navy-light/45 text-snow-dim rounded-xl hover:bg-navy-light/65 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gold hover:bg-gold-hover text-navy font-bold rounded-xl text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
