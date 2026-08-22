import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Scale,
  Calendar,
  Plus,
  Trash2,
  Edit3,
  Save,
  ChevronDown,
  ChevronUp,
  Ruler,
  Sparkles,
  Info,
  X,
  AlertCircle
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import BrandedLoader from '../components/BrandedLoader';
import { validateWeightVal, kgToLbs, lbsToKg, formatWeight } from '../utils/validation';

export default function ProgressTracking() {
  const { user, reloadUser } = useAuth();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, onConfirm: () => { }, message: '', title: '' });
  const [weightError, setWeightError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    weight: '',
    chest: '',
    biceps: '',
    waist: '',
    thighs: ''
  });

  const profile = user?.profile || {};
  const weightUnit = profile.weightUnit || (profile.unitSystem === 'imperial' ? 'lbs' : 'kg');
  const fitnessGoal = profile.fitnessGoal || 'general_health';

  // Fetch all logs
  const fetchLogs = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/progress');
      if (res.data.success) {
        setLogs(res.data.logs);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to fetch progress logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Handle Input Changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'weight') setWeightError('');
  };

  const handleWeightBlur = () => {
    setWeightError(validateWeightVal(formData.weight, weightUnit));
  };

  // Reset Form
  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      weight: '',
      chest: '',
      biceps: '',
      waist: '',
      thighs: ''
    });
    setEditingId(null);
    setShowForm(false);
    setShowMeasurements(false);
    setWeightError('');
  };

  // Open Edit Mode
  const handleEditClick = (log) => {
    setEditingId(log._id);
    const dateStr = log.date ? new Date(log.date).toISOString().split('T')[0] : '';
    let displayWeight = log.weight || '';
    if (weightUnit === 'lbs' && log.weight) {
      displayWeight = String(kgToLbs(log.weight));
    }
    setFormData({
      date: dateStr,
      weight: displayWeight,
      chest: log.measurements?.chest || '',
      biceps: log.measurements?.biceps || '',
      waist: log.measurements?.waist || '',
      thighs: log.measurements?.thighs || ''
    });

    // Expand measurements if any measurement is logged
    const hasMs = log.measurements && Object.values(log.measurements).some(val => val !== undefined && val !== null && val !== '');
    setShowMeasurements(!!hasMs);
    setShowForm(true);
    // Scroll to form smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit Form (Add or Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setWeightError('');

    const error = validateWeightVal(formData.weight, weightUnit);
    if (error) {
      setWeightError(error);
      return;
    }

    let normalizedWeight = Number(formData.weight);
    if (weightUnit === 'lbs') {
      normalizedWeight = lbsToKg(formData.weight);
    }

    // Find the log being edited to preserve historical fields (hips, arms) if they exist
    const editingLog = editingId ? logs.find(l => l._id === editingId) : null;
    const historicalHips = editingLog?.measurements?.hips;
    const historicalArms = editingLog?.measurements?.arms;

    const payload = {
      date: formData.date,
      weight: normalizedWeight,
      measurements: {
        chest: formData.chest ? Number(formData.chest) : undefined,
        biceps: formData.biceps ? Number(formData.biceps) : undefined,
        waist: formData.waist ? Number(formData.waist) : undefined,
        thighs: formData.thighs ? Number(formData.thighs) : undefined,
        // Preserve historical data if editing
        ...(historicalHips !== undefined ? { hips: historicalHips } : {}),
        ...(historicalArms !== undefined ? { arms: historicalArms } : {})
      }
    };

    try {
      if (editingId) {
        // Edit log
        const res = await api.put(`/progress/${editingId}`, payload);
        if (res.data.success) {
          setSuccessMsg('Log entry updated successfully!');
          fetchLogs();
          reloadUser(); // Reload user context to sync profile weight
          resetForm();
        }
      } else {
        // Add log
        const res = await api.post('/progress', payload);
        if (res.data.success) {
          setSuccessMsg('Log entry created successfully!');
          fetchLogs();
          reloadUser(); // Reload user context to sync profile weight
          resetForm();
        }
      }
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to save log entry.');
    }
  };

  // Delete Log
  const handleDeleteLog = (id) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Log Entry',
      message: 'Are you sure you want to delete this log entry? Your weight and body metric history will be lost.',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: async () => {
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await api.delete(`/progress/${id}`);
          if (res.data.success) {
            setSuccessMsg('Log entry deleted.');
            fetchLogs();
            reloadUser(); // Reload user context to sync profile weight
            setTimeout(() => setSuccessMsg(''), 3000);
          }
        } catch (err) {
          console.error(err);
          setErrorMsg(err.response?.data?.error || 'Failed to delete log entry.');
        }
      }
    });
  };

  // Calculations for stats
  const getLatestWeightDetails = () => {
    if (logs.length > 0) {
      const rawW = logs[logs.length - 1].weight;
      if (weightUnit === 'lbs') {
        return { val: kgToLbs(rawW), unit: 'lbs' };
      }
      return { val: rawW, unit: 'kg' };
    }
    if (profile.weight) {
      if (weightUnit === 'lbs') {
        return { val: kgToLbs(profile.weight), unit: 'lbs' };
      }
      return { val: profile.weight, unit: 'kg' };
    }
    return { val: '--', unit: weightUnit };
  };

  const getWeightChangeDetails = () => {
    if (logs.length < 2) return null;
    const latest = logs[logs.length - 1];
    const prev = logs[logs.length - 2];
    
    let diff = 0;
    if (weightUnit === 'lbs') {
      diff = Number((kgToLbs(latest.weight) - kgToLbs(prev.weight)).toFixed(1));
    } else {
      diff = Number((latest.weight - prev.weight).toFixed(1));
    }

    // Determine target success based on user onboarding goals
    let isGood = false;
    if (fitnessGoal === 'fat_loss') {
      isGood = diff < 0; // Down is good
    } else if (fitnessGoal === 'muscle_gain') {
      isGood = diff > 0; // Up is good
    } else {
      isGood = diff <= 0; // Down/flat is generally default for general fitness
    }

    return {
      diff: diff > 0 ? `+${diff}` : `${diff}`,
      unit: weightUnit,
      isGood,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
    };
  };

  const changeInfo = getWeightChangeDetails();
  const latestWeight = getLatestWeightDetails();

  // Prepare chart data format
  const chartData = logs.map(log => ({
    date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weight: weightUnit === 'lbs' ? kgToLbs(log.weight) : log.weight,
    rawDate: log.date
  })).sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate));

  const hasMeasurements = logs.some(log => log.measurements && Object.values(log.measurements).some(val => val !== undefined && val !== null && val !== ''));
  const measurementChartData = logs.map(log => {
    const ms = log.measurements || {};
    return {
      date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      Chest: ms.chest || null,
      Biceps: ms.biceps || null,
      Waist: ms.waist || null,
      Thighs: ms.thighs || null,
      rawDate: log.date
    };
  }).sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate));

  const todayString = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Progress <span className="text-gold">Tracker</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Track your weight, body measurements, and observe your long-term fitness trajectory.
          </p>
        </div>

        <button
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="flex items-center gap-2 bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-gold/5 transition-colors self-start md:self-center"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showForm ? 'Cancel Entry' : 'Log Weight'}</span>
        </button>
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

      {/* Entry Logging Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-panel p-6 rounded-2xl border border-gold/15 overflow-hidden"
          >
            <h3 className="text-lg font-bold text-snow mb-4 flex items-center gap-2">
              <Scale className="h-5 w-5 text-gold" />
              <span>{editingId ? 'Edit Log Entry' : 'New Weight Entry'}</span>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">Log Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs"
                      max={todayString}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">
                    Weight ({weightUnit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="weight"
                    min={weightUnit === 'lbs' ? "44" : "20"}
                    max={weightUnit === 'lbs' ? "660" : "300"}
                    placeholder={weightUnit === 'lbs' ? "e.g. 154.5" : "e.g. 72.5"}
                    value={formData.weight}
                    onChange={handleInputChange}
                    onBlur={handleWeightBlur}
                    className={`w-full glass-input px-4 py-3 rounded-xl text-snow text-xs focus:outline-none ${weightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                    required
                  />
                  <AnimatePresence>
                    {weightError && (
                      <motion.p
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-[10px] text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {weightError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Collapsible Body Measurements */}
              <div className="border-t border-gold/5 pt-4">
                <button
                  type="button"
                  onClick={() => setShowMeasurements(!showMeasurements)}
                  className="flex items-center gap-2 text-xs font-bold text-gold hover:text-gold-hover transition-colors"
                >
                  <Ruler className="h-4 w-4" />
                  <span>Optional Body Measurements (cm)</span>
                  {showMeasurements ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>

                <AnimatePresence>
                  {showMeasurements && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4"
                    >
                      <div>
                        <label className="block text-[9px] font-semibold text-snow-dim mb-1">Chest</label>
                        <input
                          type="number"
                          step="0.1"
                          name="chest"
                          placeholder="cm"
                          value={formData.chest}
                          onChange={handleInputChange}
                          className="w-full bg-navy/35 border border-gold/10 px-3 py-2 rounded-lg text-snow text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-semibold text-snow-dim mb-1">Biceps</label>
                        <input
                          type="number"
                          step="0.1"
                          name="biceps"
                          placeholder="cm"
                          value={formData.biceps}
                          onChange={handleInputChange}
                          className="w-full bg-navy/35 border border-gold/10 px-3 py-2 rounded-lg text-snow text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-semibold text-snow-dim mb-1">Waist</label>
                        <input
                          type="number"
                          step="0.1"
                          name="waist"
                          placeholder="cm"
                          value={formData.waist}
                          onChange={handleInputChange}
                          className="w-full bg-navy/35 border border-gold/10 px-3 py-2 rounded-lg text-snow text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-semibold text-snow-dim mb-1">Thighs</label>
                        <input
                          type="number"
                          step="0.1"
                          name="thighs"
                          placeholder="cm"
                          value={formData.thighs}
                          onChange={handleInputChange}
                          className="w-full bg-navy/35 border border-gold/10 px-3 py-2 rounded-lg text-snow text-xs"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded-xl border border-gold/20 text-snow-dim text-xs font-bold hover:bg-navy-light/40 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-gold hover:bg-gold-hover text-navy text-xs font-bold px-6 py-2.5 rounded-xl transition-colors shadow-md shadow-gold/5"
                >
                  <Save className="h-4 w-4" />
                  <span>{editingId ? 'Update Entry' : 'Save Entry'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Latest weight summary card */}
        <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex items-center gap-5">
          <div className="p-4 bg-gold/10 text-gold rounded-full">
            <Scale className="h-8 w-8" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-snow-dim uppercase tracking-wider block">Current Body Weight</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-black text-snow">{latestWeight.val}</span>
              <span className="text-sm font-bold text-snow-dim">{latestWeight.unit}</span>
            </div>
            <span className="text-[10px] text-snow-dim/75 block mt-1">
              Goal: {fitnessGoal.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Change stats card */}
        <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex items-center gap-5">
          {changeInfo ? (
            <>
              <div className={`p-4 rounded-full border ${changeInfo.direction === 'flat'
                ? 'bg-gold/10 text-gold border-gold/15'
                : changeInfo.isGood
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/15'
                }`}>
                {changeInfo.direction === 'up' ? (
                  <TrendingUp className="h-8 w-8" />
                ) : changeInfo.direction === 'down' ? (
                  <TrendingDown className="h-8 w-8" />
                ) : (
                  <Scale className="h-8 w-8" />
                )}
              </div>
              <div>
                <span className="text-[10px] font-bold text-snow-dim uppercase tracking-wider block">Change since last log</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className={`text-3xl font-black ${changeInfo.direction === 'flat'
                    ? 'text-snow'
                    : changeInfo.isGood
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                    }`}>
                    {changeInfo.diff}
                  </span>
                  <span className="text-sm font-bold text-snow-dim">{changeInfo.unit}</span>
                </div>
                <span className="text-[10px] text-snow-dim/75 block mt-1">
                  {changeInfo.isGood ? '🎉 Moving in target direction!' : '💪 Keep pushing towards target.'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 bg-navy-light/45 text-snow-dim rounded-full">
                <Info className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-snow-dim uppercase tracking-wider block">Weight Change Trend</span>
                <span className="text-sm font-bold text-snow block mt-1">Awaiting more data</span>
                <p className="text-[10px] text-snow-dim leading-relaxed">
                  Log at least 2 entries to view weight trend calculations.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Weight Chart Visualizer */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <BrandedLoader size="lg" />
        </div>
      ) : logs.length === 0 ? (
        <div className="glass-panel p-8 rounded-3xl border border-gold/15 text-center flex flex-col items-center justify-center min-h-[300px]">
          <Scale className="h-12 w-12 text-gold opacity-45 mb-4" />
          <h4 className="text-lg font-bold text-snow mb-1">No progress logs recorded</h4>
          <p className="text-xs text-snow-dim max-w-sm">
            Keep track of your fitness journey! Press "Log Weight" above to create your starting reference entry.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Recharts chart wrapper */}
          <div className="glass-panel p-6 rounded-2xl border border-gold/15">
            <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
              Weight Trajectory ({weightUnit})
            </span>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C5A880" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#C5A880" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(197, 168, 128, 0.05)" />
                  <XAxis
                    dataKey="date"
                    stroke="rgba(var(--color-snow-dim), 0.4)"
                    tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }}
                  />
                  <YAxis
                    domain={['dataMin - 3', 'dataMax + 3']}
                    stroke="rgba(var(--color-snow-dim), 0.4)"
                    tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgb(var(--color-navy-card))',
                      borderColor: 'var(--border-color)',
                      borderRadius: '12px',
                      color: 'rgb(var(--color-snow))',
                      fontSize: '11px'
                    }}
                    labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                    formatter={(value) => [`${value} ${weightUnit}`, 'Weight']}
                  />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="#C5A880"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#weightGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {hasMeasurements && (
            <div className="glass-panel p-6 rounded-2xl border border-gold/15">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
                Body Measurements Trajectory (cm)
              </span>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={measurementChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(197, 168, 128, 0.05)" />
                    <XAxis
                      dataKey="date"
                      stroke="rgba(var(--color-snow-dim), 0.4)"
                      tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }}
                    />
                    <YAxis
                      domain={['dataMin - 5', 'dataMax + 5']}
                      stroke="rgba(var(--color-snow-dim), 0.4)"
                      tick={{ fill: 'rgb(var(--color-snow-dim))', fontSize: 10 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgb(var(--color-navy-card))',
                        borderColor: 'var(--border-color)',
                        borderRadius: '12px',
                        color: 'rgb(var(--color-snow))',
                        fontSize: '11px'
                      }}
                      labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                    <Line type="monotone" connectNulls={true} dataKey="Chest" stroke="rgb(var(--color-accent))" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    <Line type="monotone" connectNulls={true} dataKey="Biceps" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    <Line type="monotone" connectNulls={true} dataKey="Waist" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    <Line type="monotone" connectNulls={true} dataKey="Thighs" stroke="#f97316" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Logs History Table list */}
          <div className="glass-panel p-6 rounded-2xl border border-gold/15">
            <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
              Progress Logs History
            </span>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gold/10 text-snow-dim font-bold">
                    <th className="pb-3 pr-2">Date</th>
                    <th className="pb-3 pr-2">Weight</th>
                    <th className="pb-3 pr-2 hidden sm:table-cell">Measurements (Chest/Biceps/Waist/Thighs)</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/5">
                  <AnimatePresence initial={false}>
                    {logs.slice().reverse().map((log) => {
                      const localDate = new Date(log.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      });

                      // Format measurements safely
                      const hasMs = log.measurements && Object.values(log.measurements).some(val => val !== undefined && val !== null && val !== '');
                      const ms = log.measurements || {};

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
                          <td className="py-4 pr-2 text-snow font-bold">
                            {formatWeight(log.weight, weightUnit)}
                          </td>
                          <td className="py-4 pr-2 text-snow-dim hidden sm:table-cell">
                            {hasMs ? (
                              <span className="bg-navy-light/45 border border-gold/5 px-2.5 py-1 rounded-md text-[10px]">
                                {ms.chest ? `Ch: ${ms.chest} ` : ''}
                                {ms.biceps ? `Bi: ${ms.biceps} ` : ''}
                                {ms.waist ? `Wa: ${ms.waist} ` : ''}
                                {ms.hips ? `Hi: ${ms.hips} ` : ''}
                                {ms.arms ? `Ar: ${ms.arms} ` : ''}
                                {ms.thighs ? `Th: ${ms.thighs} ` : ''}
                                cm
                              </span>
                            ) : (
                              <span className="opacity-45 text-[10px]">—</span>
                            )}
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => handleEditClick(log)}
                                className="p-2 text-snow-dim hover:text-gold hover:bg-gold/10 rounded-lg transition-colors"
                                title="Edit Entry"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteLog(log._id)}
                                className="p-2 text-snow-dim hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                title="Delete Entry"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        isDestructive={confirmConfig.isDestructive}
      />
    </div>
  );
}
