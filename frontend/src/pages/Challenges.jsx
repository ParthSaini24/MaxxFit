import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award, Calendar, Flame, Droplet, Moon, Dumbbell,
  Plus, X, CheckCircle, AlertCircle, TrendingUp, Info, HelpCircle
} from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import BrandedLoader from '../components/BrandedLoader';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

const Challenges = () => {
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'available'
  const [templates, setTemplates] = useState([]);
  const [activeChallenges, setActiveChallenges] = useState([]);
  const [completedChallenges, setCompletedChallenges] = useState([]);
  const [failedChallenges, setFailedChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, onConfirm: () => {}, message: '', title: '' });

  // Custom Challenge Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    type: 'water',
    targetStreak: '7',
    targetValue: ''
  });

  useBodyScrollLock(showCustomModal);

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      const res = await api.get('/challenges');
      if (res.data.success) {
        setTemplates(res.data.templates);
        setActiveChallenges(res.data.active);
        setCompletedChallenges(res.data.completed);
        setFailedChallenges(res.data.failed);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load challenges.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, []);

  const handleStartTemplate = async (templateId) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post(`/challenges/start/${templateId}`);
      if (res.data.success) {
        setSuccessMsg(res.data.message || 'Challenge started!');
        fetchChallenges();
        setActiveTab('active');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to start challenge.');
    }
  };

  const handleCancelChallenge = (userChallengeId) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Cancel Challenge',
      message: 'Are you sure you want to cancel this challenge? Your progress will be lost.',
      confirmText: 'Cancel Challenge',
      isDestructive: true,
      onConfirm: async () => {
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await api.delete(`/challenges/cancel/${userChallengeId}`);
          if (res.data.success) {
            setSuccessMsg(res.data.message || 'Challenge cancelled successfully.');
            fetchChallenges();
          }
        } catch (err) {
          console.error(err);
          setErrorMsg(err.response?.data?.error || 'Failed to cancel challenge.');
        }
      }
    });
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/challenges/custom', customForm);
      if (res.data.success) {
        setSuccessMsg(res.data.message || 'Custom challenge started!');
        setShowCustomModal(false);
        setCustomForm({
          name: '',
          type: 'water',
          targetStreak: '7',
          targetValue: ''
        });
        fetchChallenges();
        setActiveTab('active');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to start custom challenge.');
    }
  };

  const getMetricIcon = (type) => {
    switch (type) {
      case 'water': return <Droplet className="h-5 w-5 text-blue-400" />;
      case 'sleep': return <Moon className="h-5 w-5 text-purple-400" />;
      case 'workout': return <Dumbbell className="h-5 w-5 text-orange-400" />;
      case 'calories': return <Flame className="h-5 w-5 text-emerald-400" />;
      default: return <Award className="h-5 w-5 text-gold" />;
    }
  };

  const getPercentage = (value, target) => {
    if (!target) return 0;
    return Math.min(Math.round((value / target) * 100), 100);
  };

  return (
    <div className="space-y-6">
      {/* Notifications banner */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 bg-red-950/40 border border-red-500/20 text-red-400 p-4 rounded-xl text-xs"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl text-xs"
          >
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header section with Custom Streak Creator Trigger */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-navy-light/10 p-4 rounded-2xl border border-gold/5">
        <div>
          <h2 className="text-xl font-bold text-snow">Fitness Challenges</h2>
          <p className="text-xs text-snow-dim">Opt-in to custom streak targets and track consistency over time.</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowCustomModal(true)}
          className="flex items-center gap-1.5 bg-gold hover:bg-gold-hover text-navy font-bold px-4 py-2 rounded-xl text-xs shadow-lg shadow-gold/5 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create Custom Streak</span>
        </motion.button>
      </div>

      {/* Toggle Tabs */}
      <div className="flex bg-navy-light/35 border border-gold/10 p-1 rounded-xl w-full max-w-md mx-auto sm:mx-0">
        {[
          { id: 'active', label: 'My Active Challenges' },
          { id: 'available', label: 'Available Templates' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 text-center py-2 rounded-lg text-xs font-bold transition-all ${activeTab === tab.id
                ? 'bg-gold text-navy font-black shadow-lg'
                : 'text-snow-dim hover:text-snow'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <BrandedLoader size="lg" />
        </div>
      ) : activeTab === 'available' ? (
        /* AVAILABLE CHALLENGES TAB */
        templates.length === 0 ? (
          <div className="text-center py-12 text-xs text-snow-dim">
            No templates available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((challenge, i) => (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={challenge._id}
                className="glass-panel p-5 rounded-2xl border border-gold/15 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="p-2 bg-gold/10 border border-gold/10 rounded-xl">
                      {getMetricIcon(challenge.type)}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold bg-gold/10 px-2 py-0.5 rounded-md border border-gold/10">
                      {challenge.duration} Days
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-snow">{challenge.name}</h3>
                    <p className="text-xs text-snow-dim mt-1.5 leading-relaxed">{challenge.description}</p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-gold/5 flex items-center justify-between gap-4">
                  <span className="text-[10px] text-snow-dim italic">
                    Goal: {challenge.type === 'water' ? `${challenge.targetValue} ml/day` : challenge.type === 'sleep' ? `${challenge.targetValue} hrs/night` : challenge.type === 'calories' ? 'Within budget' : '1 workout/day'}
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleStartTemplate(challenge._id)}
                    className="bg-gold/10 hover:bg-gold hover:text-navy text-gold text-xs font-bold px-3 py-1.5 rounded-lg border border-gold/20 transition-all shadow-sm"
                  >
                    Start Challenge
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        )
      ) : (
        /* MY ACTIVE CHALLENGES TAB */
        <div className="space-y-8">
          {activeChallenges.length === 0 ? (
            <div className="glass-panel p-8 rounded-3xl border border-gold/15 text-center flex flex-col items-center justify-center min-h-[220px]">
              <Flame className="h-10 w-10 text-gold opacity-45 mb-3" />
              <h4 className="text-sm font-bold text-snow mb-1">No active challenges</h4>
              <p className="text-xs text-snow-dim max-w-sm mb-4">
                Challenge yourself! Switch to "Available Templates" to join a program or build your own custom streak target.
              </p>
              <button
                onClick={() => setActiveTab('available')}
                className="bg-gold text-navy text-xs font-bold px-4 py-2 rounded-xl"
              >
                Browse Templates
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeChallenges.map((uc) => {
                const percent = getPercentage(uc.progress, uc.challenge.duration);
                return (
                  <div key={uc._id} className="glass-panel p-5 rounded-2xl border border-gold/15 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gold/10 border border-gold/10 rounded-xl">
                          {getMetricIcon(uc.challenge.type)}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-snow">{uc.challenge.name}</h3>
                          <span className="text-[10px] text-snow-dim block mt-0.5">Started {new Date(uc.startDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950/20 px-2 py-0.5 rounded-md border border-purple-500/10">
                            Streak: {uc.streak}d
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-gold bg-gold/5 px-2 py-0.5 rounded-md border border-gold/10">
                            Target: {uc.challenge.duration}d
                          </span>
                        </div>
                        <button
                          onClick={() => handleCancelChallenge(uc._id)}
                          className="p-1.5 text-snow-dim hover:text-red-400 hover:bg-red-950/20 rounded-lg transition-colors ml-1 cursor-pointer"
                          title="Cancel Challenge"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between items-center text-[10px] text-snow-dim">
                        <span>Adherence Progress</span>
                        <span className="font-bold text-gold">{uc.progress} / {uc.challenge.duration} Days ({percent}%)</span>
                      </div>
                      <div className="h-2.5 bg-navy-light rounded-full overflow-hidden border border-gold/10 relative">
                        <motion.div
                          className="h-full bg-gold shadow-lg shadow-gold/20"
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Simple Completed / History List */}
          {(completedChallenges.length > 0 || failedChallenges.length > 0) && (
            <div className="glass-panel p-6 rounded-2xl border border-gold/15 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-snow-dim block border-b border-gold/5 pb-2">
                Challenge History Log
              </span>

              <div className="space-y-3">
                {[...completedChallenges, ...failedChallenges].map((hc) => (
                  <div key={hc._id} className="flex justify-between items-center bg-navy-light/20 border border-gold/5 p-3.5 rounded-xl text-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-navy border border-gold/5 rounded-lg shrink-0">
                        {getMetricIcon(hc.challenge.type)}
                      </div>
                      <div>
                        <h4 className="font-bold text-snow">{hc.challenge.name}</h4>
                        <span className="text-[10px] text-snow-dim block mt-0.5">
                          {hc.status === 'completed'
                            ? `Completed on ${new Date(hc.completedAt).toLocaleDateString()}`
                            : `Failed (Duration window elapsed)`
                          }
                        </span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${hc.status === 'completed'
                        ? 'text-emerald-400 bg-emerald-950/20 border border-emerald-500/10'
                        : 'text-rose-400 bg-rose-950/20 border border-rose-500/10'
                      }`}>
                      {hc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Streak Challenge Modal */}
      <AnimatePresence>
        {showCustomModal && (
          <div className="fixed inset-0 bg-navy/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm glass-panel p-6 rounded-2xl relative border border-gold/25 max-h-[90vh] overflow-y-auto overscroll-contain"
            >
              <button
                onClick={() => setShowCustomModal(false)}
                className="absolute top-4 right-4 text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-snow mb-4 flex items-center gap-2">
                <Flame className="h-5 w-5 text-gold" />
                <span>Create Custom Streak</span>
              </h3>

              <form onSubmit={handleCustomSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Challenge Name</label>
                  <input
                    type="text"
                    required
                    value={customForm.name}
                    onChange={(e) => setCustomForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. 10-Day Workout Sprint"
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Activity Metric</label>
                  <select
                    value={customForm.type}
                    onChange={(e) => setCustomForm(p => ({ ...p, type: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none bg-navy"
                  >
                    <option value="water">💧 Water Intake (ml)</option>
                    <option value="sleep">🌙 Sleep duration (hrs)</option>
                    <option value="workout">🏋️ Workouts logged</option>
                    <option value="calories">🔥 Calorie budget compliance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">Target Streak Length (Days)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="60"
                    value={customForm.targetStreak}
                    onChange={(e) => setCustomForm(p => ({ ...p, targetStreak: e.target.value }))}
                    className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                  />
                </div>

                {/* Show target value threshold input conditionally */}
                {(customForm.type === 'water' || customForm.type === 'sleep') && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">
                      {customForm.type === 'water' ? 'Target Water (ml/day)' : 'Target Sleep (hrs/night)'}
                    </label>
                    <input
                      type="number"
                      required
                      placeholder={customForm.type === 'water' ? 'e.g. 3000' : 'e.g. 8'}
                      value={customForm.targetValue}
                      onChange={(e) => setCustomForm(p => ({ ...p, targetValue: e.target.value }))}
                      className="w-full glass-input px-3 py-2 rounded-lg text-sm focus:outline-none"
                    />
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 rounded-lg text-sm mt-4 shadow-lg shadow-gold/10"
                >
                  Start Custom Streak
                </motion.button>
              </form>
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
        isDestructive={confirmConfig.isDestructive}
      />
    </div>
  );
};

export default Challenges;
