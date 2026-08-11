import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Moon,
  Plus,
  Trash2,
  Calendar,
  Settings,
  X,
  Sparkles,
  AlertCircle,
  Clock,
  Star
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ComposedChart,
  Line,
  Legend
} from 'recharts';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

export default function SleepTracking() {
  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const todayString = getLocalDateString(new Date());

  const [selectedDate, setSelectedDate] = useState(todayString);
  const [logs, setLogs] = useState([]);
  const [totalHours, setTotalHours] = useState(0);
  const [sleepGoal, setSleepGoal] = useState(8);
  const [weeklyTrend, setWeeklyTrend] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals & Inputs
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [tempGoal, setTempGoal] = useState(8);

  useBodyScrollLock(showGoalModal);

  // Sleep log form fields
  const [bedtime, setBedtime] = useState('');
  const [wakeTime, setWakeTime] = useState('');
  const [hoursInput, setHoursInput] = useState('');
  const [quality, setQuality] = useState(3);
  const [inputMode, setInputMode] = useState('range'); // 'range' or 'duration'
  const [submitting, setSubmitting] = useState(false);

  // Helper: Calculate sleep duration from bedtime and wakeTime
  const calculateSleepDuration = (bed, wake) => {
    if (!bed || !wake) return 0;
    const [bedH, bedM] = bed.split(':').map(Number);
    const [wakeH, wakeM] = wake.split(':').map(Number);

    let bedMinutes = bedH * 60 + bedM;
    let wakeMinutes = wakeH * 60 + wakeM;

    if (wakeMinutes < bedMinutes) {
      // Slept past midnight
      wakeMinutes += 24 * 60;
    }

    const diffMinutes = wakeMinutes - bedMinutes;
    const diffHours = diffMinutes / 60;
    return Math.round(diffHours * 10) / 10;
  };

  // Fetch Sleep Logs on date change or load
  const fetchSleepLogs = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/sleep?date=${selectedDate}`);
      if (res.data.success) {
        setLogs(res.data.logs || []);
        setTotalHours(res.data.totalHours || 0);
        setSleepGoal(res.data.sleepGoal || 8);
        setTempGoal(res.data.sleepGoal || 8);
        setWeeklyTrend(res.data.weeklyTrend || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to load sleep logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSleepLogs();

    const handleSleepLogged = () => {
      fetchSleepLogs();
    };
    window.addEventListener('sleep-logged', handleSleepLogged);
    return () => {
      window.removeEventListener('sleep-logged', handleSleepLogged);
    };
  }, [selectedDate]);

  // Log Sleep Submit
  const handleSleepSubmit = async (e) => {
    e.preventDefault();
    let hours = 0;

    if (inputMode === 'range') {
      hours = calculateSleepDuration(bedtime, wakeTime);
      if (hours <= 0) {
        setErrorMsg('Please specify a valid bedtime and wake time.');
        return;
      }
    } else {
      hours = parseFloat(hoursInput);
      if (!hours || hours <= 0 || hours > 24) {
        setErrorMsg('Please enter a valid sleep duration (1-24 hours).');
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/sleep', {
        hoursSlept: hours,
        quality,
        bedtime: inputMode === 'range' ? bedtime : undefined,
        wakeTime: inputMode === 'range' ? wakeTime : undefined,
        date: selectedDate
      });
      if (res.data.success) {
        setBedtime('');
        setWakeTime('');
        setHoursInput('');
        setQuality(3);
        fetchSleepLogs();
        setSuccessMsg(`Logged ${hours} hours of sleep successfully!`);
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to log sleep.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Log entry
  const handleDeleteLog = async (id) => {
    setErrorMsg('');
    try {
      const res = await api.delete(`/sleep/${id}`);
      if (res.data.success) {
        fetchSleepLogs();
        setSuccessMsg('Sleep log entry removed.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to delete log entry.');
    }
  };

  // Update Daily Goal Override
  const handleUpdateGoal = async (e) => {
    e.preventDefault();
    const goalVal = parseFloat(tempGoal);
    if (!goalVal || goalVal < 4 || goalVal > 16) {
      setErrorMsg('Goal must be between 4 and 16 hours.');
      return;
    }

    setErrorMsg('');
    try {
      const res = await api.put('/sleep/goal', {
        sleepGoal: goalVal
      });
      if (res.data.success) {
        setSleepGoal(res.data.sleepGoal);
        setShowGoalModal(false);
        setSuccessMsg('Daily sleep goal updated.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to update goal.');
    }
  };

  // Percent calculation
  const percent = Math.min(Math.round((totalHours / sleepGoal) * 100), 100);

  const qualityLabels = {
    1: 'Poor',
    2: 'Restless',
    3: 'Normal',
    4: 'Good',
    5: 'Excellent'
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Sleep <span className="text-gold">Tracking</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Monitor sleep durations, track quality scores, and maintain optimal recovery targets.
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
          {/* Left Column: Logging Form & History */}
          <div className="lg:col-span-2 space-y-6">

            {/* Logging Input Panel */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-5">
              <div className="flex items-center justify-between border-b border-gold/10 pb-3">
                <h3 className="text-md font-bold text-snow flex items-center gap-2">
                  <Moon className="h-4 w-4 text-gold" />
                  <span>Log Sleep Duration</span>
                </h3>

                {/* Input Mode Toggle */}
                <div className="flex bg-navy rounded-lg p-0.5 border border-gold/10">
                  <button
                    onClick={() => setInputMode('range')}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${inputMode === 'range' ? 'bg-gold text-navy' : 'text-snow-dim hover:text-snow'}`}
                  >
                    Time Range
                  </button>
                  <button
                    onClick={() => setInputMode('duration')}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${inputMode === 'duration' ? 'bg-gold text-navy' : 'text-snow-dim hover:text-snow'}`}
                  >
                    Direct Hours
                  </button>
                </div>
              </div>

              <form onSubmit={handleSleepSubmit} className="space-y-6">
                {inputMode === 'range' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Bedtime</label>
                      <div className="relative">
                        <input
                          type="time"
                          value={bedtime}
                          onChange={(e) => setBedtime(e.target.value)}
                          className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Wake Time</label>
                      <div className="relative">
                        <input
                          type="time"
                          value={wakeTime}
                          onChange={(e) => setWakeTime(e.target.value)}
                          className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Sleep Duration (Hours)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 7.5"
                      value={hoursInput}
                      onChange={(e) => setHoursInput(e.target.value)}
                      className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs focus:outline-none"
                      min="0.5"
                      max="24"
                      required
                    />
                  </div>
                )}

                {/* Show duration calculation if in range mode */}
                {inputMode === 'range' && bedtime && wakeTime && (
                  <div className="bg-navy/40 border border-gold/10 p-3 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-snow-dim flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-gold" />
                      Calculated duration:
                    </span>
                    <span className="font-extrabold text-gold text-sm">
                      {calculateSleepDuration(bedtime, wakeTime)} Hours
                    </span>
                  </div>
                )}

                {/* Quality Ratings */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">Sleep Quality</label>
                  <div className="flex gap-2.5">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setQuality(val)}
                        className={`flex-1 py-3 px-2 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1
                          ${quality === val
                            ? 'bg-gold/15 border-gold text-gold shadow-md'
                            : 'bg-navy-light/25 border-gold/5 text-snow-dim hover:text-snow hover:border-gold/10'
                          }`}
                      >
                        <span className="text-[10px]">{val}</span>
                        <span className="text-[9px] font-medium hidden sm:inline">{qualityLabels[val]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gold hover:bg-gold-hover text-navy text-xs font-bold py-3.5 px-5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-gold/5 transition-colors"
                >
                  {submitting ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Log Sleep Entry</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Past Logs Table */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2 mb-4">
                Daily Sleep logs history
              </span>

              {logs.length === 0 ? (
                <p className="text-xs text-snow-dim italic text-center py-6">
                  No sleep details logged for this date. Go sleep well and track your entries!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gold/10 text-snow-dim font-bold">
                        <th className="pb-3 pr-2">Interval</th>
                        <th className="pb-3 pr-2">Hours Slept</th>
                        <th className="pb-3 pr-2">Quality</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gold/5">
                      <AnimatePresence initial={false}>
                        {logs.map((log) => {
                          const timingStr = log.bedtime && log.wakeTime
                            ? `${log.bedtime} - ${log.wakeTime}`
                            : 'Manual Entry';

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
                                <span className="text-purple-400"><Clock className="h-3.5 w-3.5" /></span>
                                <span>{timingStr}</span>
                              </td>
                              <td className="py-4 pr-2 text-snow font-bold">
                                {log.hoursSlept} hrs
                              </td>
                              <td className="py-4 pr-2 font-semibold text-gold">
                                <span className="flex items-center gap-1">
                                  <Star className="h-3 w-3 fill-gold" />
                                  <span>{log.quality} / 5 ({qualityLabels[log.quality || 3]})</span>
                                </span>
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

          {/* Right Column: Visual Goal Ring & Weekly Trend Chart */}
          <div className="space-y-6">

            {/* Goal Ring Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col items-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim mb-6 self-start">Sleep Goal Progress</span>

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
                    stroke="#a855f7" // purple-500
                    className="fill-transparent"
                    strokeWidth="10"
                    strokeDasharray={440}
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * percent) / 100 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-snow">{totalHours}</span>
                  <span className="text-[10px] text-snow-dim font-bold uppercase tracking-wider">/ {sleepGoal} hrs</span>
                </div>
              </div>

              <div className="mt-6 space-y-1">
                <h4 className="text-md font-bold text-snow">
                  {sleepGoal - totalHours > 0
                    ? `${(sleepGoal - totalHours).toFixed(1)} hrs remaining`
                    : `${Math.abs(sleepGoal - totalHours).toFixed(1)} hrs over goal`
                  }
                </h4>
                <p className="text-xs text-snow-dim">
                  {percent}% of daily sleep target logged
                </p>
              </div>
            </div>

            {/* Weekly Trend Recharts Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2">
                Weekly Sleep Trends
              </span>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={weeklyTrend} margin={{ top: 10, right: -10, left: -25, bottom: 0 }}>
                    <XAxis
                      dataKey="label"
                      stroke="rgb(var(--color-snow-dim))"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      stroke="rgb(var(--color-snow-dim))"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 5]}
                      stroke="rgb(var(--color-snow-dim))"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'rgb(var(--color-navy-card))',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: 'rgb(var(--color-snow))'
                      }}
                      itemStyle={{ color: 'rgb(var(--color-accent))' }}
                      labelStyle={{ color: 'rgb(var(--color-snow-dim))', fontWeight: 'bold' }}
                      cursor={{ fill: 'rgba(var(--color-accent), 0.05)' }}
                    />
                    <Bar yAxisId="left" dataKey="hours" radius={[4, 4, 0, 0]}>
                      {weeklyTrend.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.hours >= sleepGoal ? 'rgb(var(--color-accent))' : '#a855f7'}
                        />
                      ))}
                    </Bar>
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="quality"
                      name="Quality"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-between text-[9px] text-snow-dim px-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-gold"></span>
                  <span>Goal Met</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                  <span>Below Goal</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#10b981]"></span>
                  <span>Quality (1-5)</span>
                </div>
              </div>
            </div>

            {/* Recovery Guidelines Card */}
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 text-xs text-snow-dim leading-relaxed space-y-2.5">
              <h4 className="font-bold text-snow flex items-center gap-1.5 mb-1 text-purple-400">
                <Moon className="h-4 w-4" />
                <span>Sleep & Recovery Tips</span>
              </h4>
              <p>Maintaining a stable bedtime and waking timing is highly correlated with circadian rhythm alignment, hormone regulation, and cognitive capacity.</p>
              <p className="text-gold font-semibold">• Highly active athletes require higher duration goals (+30-60min) for physical muscle rebuild.</p>
              <p className="text-gold font-semibold">• Avoid blue light exposure 60-90 minutes before bedtime to support melatonin release.</p>
            </div>

          </div>
        </div>
      )}

      {/* Sleep Goal Modal Override */}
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

              <h3 className="text-lg font-bold text-snow">Configure Daily Sleep Goal</h3>
              <p className="text-xs text-snow-dim">Set a custom sleep goal (in hours) to adjust your physical recovery requirements.</p>

              <form onSubmit={handleUpdateGoal} className="space-y-4 pt-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim mb-2">Sleep Target (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={tempGoal}
                    onChange={(e) => setTempGoal(e.target.value)}
                    className="w-full glass-input px-4 py-3 rounded-xl text-snow text-xs"
                    min="4"
                    max="16"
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
