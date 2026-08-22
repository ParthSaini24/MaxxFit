import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Weight,
  Ruler,
  Sparkles,
  Flame,
  Save,
  Apple,
  Dumbbell,
  Calculator,
  AlertCircle,
  Plus,
  Search,
  X,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  Trophy,
  Award,
  ShieldCheck,
  Star
} from 'lucide-react';
import BrandedLoader from '../components/BrandedLoader';
import api from '../services/api';
import leagueService from '../services/leagueService';
import LeagueBadge from '../components/league/LeagueBadge';
import XpProgressBar from '../components/league/XpProgressBar';
import AchievementShowcase from '../components/league/AchievementShowcase';
import BadgeShowcaseModal from '../components/league/BadgeShowcaseModal';
import LeagueRoadmap from '../components/league/LeagueRoadmap';
import { validateWeightVal, validateDOBVal, calculateAge, validateHeightVal, validatePasswordVal, cmToFeetInches, feetInchesToCm, kgToLbs, lbsToKg, formatHeight, formatWeight } from '../utils/validation';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

const CONDITION_CATEGORIES = {
  'Metabolic': [
    { key: 'type_2_diabetes', label: 'Type 2 Diabetes' },
    { key: 'prediabetes', label: 'Prediabetes' },
    { key: 'chronic_kidney_disease', label: 'Chronic Kidney Disease' }
  ],
  'Heart Health': [
    { key: 'hypertension', label: 'Hypertension' },
    { key: 'high_cholesterol', label: 'High Cholesterol' }
  ],
  'Digestive': [
    { key: 'ibs', label: 'IBS (Irritable Bowel)' },
    { key: 'celiac_disease', label: 'Celiac Disease' },
    { key: 'lactose_intolerance', label: 'Lactose Intolerance' }
  ],
  'Hormonal': [
    { key: 'pcos', label: 'PCOS' }
  ],
  'Joint Health': [
    { key: 'gout', label: 'Gout' }
  ],
  'Allergies': [
    { key: 'nut_allergy', label: 'Nut Allergy' },
    { key: 'egg_allergy', label: 'Egg Allergy' },
    { key: 'seafood_allergy', label: 'Seafood Allergy' }
  ],
  'Other': [
    { key: 'other', label: 'Other / Not Listed' }
  ]
};

const formatDOBForInput = (dob) => {
  if (!dob) return '';
  try {
    return new Date(dob).toISOString().split('T')[0];
  } catch {
    return '';
  }
};

const Profile = () => {
  const { user, reloadUser } = useAuth();

  const userHeightUnit = user?.profile?.heightUnit || (user?.profile?.unitSystem === 'imperial' ? 'ft_in' : 'cm');
  const userWeightUnit = user?.profile?.weightUnit || (user?.profile?.unitSystem === 'imperial' ? 'lbs' : 'kg');

  const initialImperial = userHeightUnit === 'ft_in' && user?.profile?.height
    ? cmToFeetInches(user.profile.height)
    : { feet: '', inches: '' };
  const initialWeightLbs = userWeightUnit === 'lbs' && user?.profile?.weight
    ? String(kgToLbs(user.profile.weight))
    : '';

  const [formData, setFormData] = useState({
    name: user?.profile?.name || '',
    dateOfBirth: formatDOBForInput(user?.profile?.dateOfBirth),
    gender: user?.profile?.gender || 'male',
    heightUnit: userHeightUnit,
    weightUnit: userWeightUnit,
    height: user?.profile?.height || '',
    weight: user?.profile?.weight || '',
    heightFeet: initialImperial.feet,
    heightInches: initialImperial.inches,
    weightLbs: initialWeightLbs,
    activityLevel: user?.profile?.activityLevel || 'moderately_active',
    fitnessGoal: user?.profile?.fitnessGoal || 'fat_loss',
    dietPreference: user?.profile?.dietPreference || 'non-veg',
    experienceLevel: user?.profile?.experienceLevel || 'beginner',
    includeSupplements: user?.profile?.includeSupplements !== false,
    medicalConditions: user?.profile?.medicalConditions || [],
    restDaysCount: typeof user?.profile?.restDaysCount === 'number' ? user.profile.restDaysCount : 2,
    preferredRestDays: Array.isArray(user?.profile?.preferredRestDays) && user.profile.preferredRestDays.length > 0
      ? user.profile.preferredRestDays
      : ['Saturday', 'Sunday']
  });

  const [showModal, setShowModal] = useState(false);
  const [showShowcaseModal, setShowShowcaseModal] = useState(false);
  const [showRoadmapModal, setShowRoadmapModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customCondition, setCustomCondition] = useState('');

  useBodyScrollLock(showModal);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // League & XP Foundation System States
  const [leagueStatus, setLeagueStatus] = useState(null);
  const [leagueProgress, setLeagueProgress] = useState(null);
  const [leagueStats, setLeagueStats] = useState(null);

  React.useEffect(() => {
    if (user?.profile) {
      const hUnit = user.profile.heightUnit || (user.profile.unitSystem === 'imperial' ? 'ft_in' : 'cm');
      const wUnit = user.profile.weightUnit || (user.profile.unitSystem === 'imperial' ? 'lbs' : 'kg');
      const impHeight = hUnit === 'ft_in' && user.profile.height ? cmToFeetInches(user.profile.height) : { feet: '', inches: '' };
      const impWeight = wUnit === 'lbs' && user.profile.weight ? String(kgToLbs(user.profile.weight)) : '';

      setFormData(prev => ({
        ...prev,
        name: prev.name || user.profile.name || user.name || '',
        dateOfBirth: prev.dateOfBirth || formatDOBForInput(user.profile.dateOfBirth) || '',
        gender: prev.gender || user.profile.gender || 'male',
        heightUnit: prev.heightUnit || hUnit,
        weightUnit: prev.weightUnit || wUnit,
        height: prev.height || user.profile.height || '',
        weight: prev.weight || user.profile.weight || '',
        heightFeet: prev.heightFeet || impHeight.feet || '',
        heightInches: prev.heightInches || impHeight.inches || '',
        weightLbs: prev.weightLbs || impWeight || '',
        activityLevel: prev.activityLevel || user.profile.activityLevel || 'moderately_active',
        fitnessGoal: prev.fitnessGoal || user.profile.fitnessGoal || 'fat_loss',
        dietPreference: prev.dietPreference || user.profile.dietPreference || 'non-veg',
        experienceLevel: prev.experienceLevel || user.profile.experienceLevel || 'beginner',
        includeSupplements: user.profile.includeSupplements !== false,
        medicalConditions: prev.medicalConditions?.length ? prev.medicalConditions : (user.profile.medicalConditions || []),
        restDaysCount: typeof user.profile.restDaysCount === 'number' ? user.profile.restDaysCount : (prev.restDaysCount || 2),
        preferredRestDays: Array.isArray(user.profile.preferredRestDays) && user.profile.preferredRestDays.length > 0
          ? user.profile.preferredRestDays
          : (prev.preferredRestDays || ['Saturday', 'Sunday'])
      }));
    }
  }, [user]);

  React.useEffect(() => {
    const fetchLeagueData = async () => {
      try {
        const [statusRes, progressRes, statsRes] = await Promise.all([
          leagueService.getStatus(),
          leagueService.getProgress(),
          leagueService.getStats()
        ]);
        if (statusRes.data.success) setLeagueStatus(statusRes.data);
        if (progressRes.data.success) setLeagueProgress(progressRes.data);
        if (statsRes.data.success) setLeagueStats(statsRes.data);
      } catch (err) {
        console.error('Failed to fetch league data for profile:', err);
      }
    };
    fetchLeagueData();
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordSuccess('');
    setPasswordError('');

    const linkedProviders = user?.linkedAuthProviders || [];
    const isSetFlow = linkedProviders.length === 1 && linkedProviders[0] === 'google';

    const pwdErr = validatePasswordVal(passwordData.newPassword);
    if (pwdErr) {
      setPasswordError(pwdErr);
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      const endpoint = isSetFlow ? '/auth/set-password' : '/auth/change-password';
      const payload = isSetFlow 
        ? { newPassword: passwordData.newPassword, confirmPassword: passwordData.confirmPassword }
        : { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword, confirmPassword: passwordData.confirmPassword };

      const res = await api.post(endpoint, payload);
      if (res.data.success) {
        setPasswordSuccess(res.data.message);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
        await reloadUser();
      }
    } catch (err) {
      console.error(err);
      setPasswordError(err.response?.data?.error || 'Failed to update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const getConditionLabel = (key) => {
    const list = {
      type_2_diabetes: 'Type 2 Diabetes',
      prediabetes: 'Prediabetes',
      hypertension: 'Hypertension',
      high_cholesterol: 'High Cholesterol',
      ibs: 'IBS',
      celiac_disease: 'Celiac Disease',
      lactose_intolerance: 'Lactose Intolerance',
      pcos: 'PCOS',
      gout: 'Gout',
      nut_allergy: 'Nut Allergy',
      egg_allergy: 'Egg Allergy',
      seafood_allergy: 'Seafood Allergy',
      chronic_kidney_disease: 'Chronic Kidney Disease'
    };
    return list[key] || key;
  };

  const handleRemoveCondition = (key) => {
    setFormData(prev => ({
      ...prev,
      medicalConditions: prev.medicalConditions.filter(c => c !== key)
    }));
  };

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [dobError, setDobError] = useState('');
  const [heightError, setHeightError] = useState('');
  const [weightError, setWeightError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear validation error when editing
    if (name === 'dateOfBirth') setDobError('');
    if (name === 'height' || name === 'heightFeet' || name === 'heightInches') setHeightError('');
    if (name === 'weight' || name === 'weightLbs') setWeightError('');
  };

  const handleHeightUnitChange = (newUnit) => {
    if (newUnit === formData.heightUnit) return;
    setHeightError('');

    if (newUnit === 'ft_in') {
      const cmVal = formData.height;
      const { feet, inches } = cmToFeetInches(cmVal);
      setFormData(prev => ({
        ...prev,
        heightUnit: 'ft_in',
        heightFeet: feet,
        heightInches: inches
      }));
    } else {
      const cmVal = feetInchesToCm(formData.heightFeet, formData.heightInches);
      setFormData(prev => ({
        ...prev,
        heightUnit: 'cm',
        height: cmVal ? String(cmVal) : ''
      }));
    }
  };

  const handleWeightUnitChange = (newUnit) => {
    if (newUnit === formData.weightUnit) return;
    setWeightError('');

    if (newUnit === 'lbs') {
      const lbsVal = kgToLbs(formData.weight);
      setFormData(prev => ({
        ...prev,
        weightUnit: 'lbs',
        weightLbs: lbsVal ? String(lbsVal) : ''
      }));
    } else {
      const kgVal = lbsToKg(formData.weightLbs);
      setFormData(prev => ({
        ...prev,
        weightUnit: 'kg',
        weight: kgVal ? String(kgVal) : ''
      }));
    }
  };

  const handleDOBBlur = () => {
    setDobError(validateDOBVal(formData.dateOfBirth));
  };

  const handleHeightBlur = () => {
    setHeightError(validateHeightVal(
      formData.height,
      formData.heightUnit,
      { feet: formData.heightFeet, inches: formData.heightInches }
    ));
  };

  const handleWeightBlur = () => {
    const val = formData.weightUnit === 'lbs' ? formData.weightLbs : formData.weight;
    setWeightError(validateWeightVal(val, formData.weightUnit));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    
    let hasError = false;

    // Validate DOB
    const dobErr = validateDOBVal(formData.dateOfBirth);
    if (dobErr) {
      setDobError(dobErr);
      hasError = true;
    } else {
      setDobError('');
    }

    // Validate Height
    const heightErr = validateHeightVal(
      formData.height,
      formData.heightUnit,
      { feet: formData.heightFeet, inches: formData.heightInches }
    );
    if (heightErr) {
      setHeightError(heightErr);
      hasError = true;
    } else {
      setHeightError('');
    }

    // Validate Weight
    const weightVal = formData.weightUnit === 'lbs' ? formData.weightLbs : formData.weight;
    const weightErr = validateWeightVal(weightVal, formData.weightUnit);
    if (weightErr) {
      setWeightError(weightErr);
      hasError = true;
    } else {
      setWeightError('');
    }

    if (formData.preferredRestDays.length !== formData.restDaysCount) {
      setErrorMsg(`Please select exactly ${formData.restDaysCount} rest day${formData.restDaysCount > 1 ? 's' : ''}.`);
      return;
    }

    if (hasError) return;

    setLoading(true);

    let normalizedHeight = Number(formData.height);
    let normalizedWeight = Number(formData.weight);

    if (formData.heightUnit === 'ft_in') {
      normalizedHeight = feetInchesToCm(formData.heightFeet, formData.heightInches);
    }
    if (formData.weightUnit === 'lbs') {
      normalizedWeight = lbsToKg(formData.weightLbs);
    }

    const payload = {
      ...formData,
      height: normalizedHeight,
      weight: normalizedWeight,
      heightUnit: formData.heightUnit,
      weightUnit: formData.weightUnit
    };

    try {
      const res = await api.put('/profile', payload);
      if (res.data.success) {
        setSuccessMsg('Profile updated successfully!');
        await reloadUser();
        // Clear message after 3 seconds
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const metrics = user?.metrics || {};
  const targets = metrics.targets || {};

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h2 className="text-3xl font-extrabold text-snow tracking-tight">
          Your <span className="text-gold">Profile</span>
        </h2>
        <p className="text-snow-dim mt-1 text-sm">
          Keep your body metrics up to date to get precise meal and workout suggestions.
        </p>
      </div>

      {/* Lifetime Platform Stats Overview */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-xl space-y-4"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center font-black text-lg">
              {(user?.profile?.name || 'A')[0].toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{user?.profile?.name || 'Athlete'}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fitness Level: <span className="text-amber-600 dark:text-amber-400 font-semibold uppercase">{user?.profile?.experienceLevel || 'Beginner'}</span> • Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '2026'}
              </p>
            </div>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs">
            Goal: <span className="text-slate-900 dark:text-white capitalize">{user?.profile?.fitnessGoal?.replace('_', ' ') || 'Fat Loss'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">Total Workouts</span>
            <h4 className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{user?.stats?.totalWorkoutsCompleted || 0} Completed</h4>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">Active Days</span>
            <h4 className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">{user?.stats?.processedDays || 0} Days Logged</h4>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">Water Consumed</span>
            <h4 className="text-lg font-black text-blue-600 dark:text-blue-400 mt-0.5">{((user?.stats?.totalWaterGoalsCompleted || 0) * 3).toLocaleString()} L Total</h4>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">Current Streak</span>
            <h4 className="text-lg font-black text-purple-600 dark:text-purple-400 mt-0.5">{user?.stats?.currentStreak || 0} Days</h4>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Edit Form Column */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-6 md:p-8 rounded-2xl shadow-xl border border-gold/15"
          >
            <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gold/10 text-gold rounded-lg">
                  <User className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-snow">Edit Profile Details</h3>
              </div>
            </div>

            {metrics.requiresSupervision && (
              <div className="bg-amber-950/40 text-amber-200 border border-amber-500/20 p-4 rounded-xl text-xs mb-6 flex gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <span className="font-bold uppercase tracking-wider block mb-1">Medical Supervision Required</span>
                  {metrics.medicalWarnings?.map((warning, idx) => (
                    <p key={idx} className="leading-relaxed">{warning}</p>
                  ))}
                </div>
              </div>
            )}

            {successMsg && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500/20 p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                {successMsg}
              </div>
            )}

            {errorMsg && (
              <div className="bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-500/20 p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Row 1: Name & Date of Birth */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                    placeholder="Athletic Name"
                    required
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                      Date of Birth
                    </label>
                    {(calculateAge(formData.dateOfBirth) !== null || user?.profile?.age) && (
                      <span className="text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        Age: {calculateAge(formData.dateOfBirth) ?? user?.profile?.age}
                      </span>
                    )}
                  </div>
                  <input
                    type="date"
                    name="dateOfBirth"
                    max={new Date().toISOString().split('T')[0]}
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    onClick={(e) => e.target.showPicker?.()}
                    onBlur={handleDOBBlur}
                    className={`w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none cursor-pointer ${dobError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                    placeholder="DD/MM/YYYY"
                    required
                  />
                  <AnimatePresence>
                    {dobError && (
                      <motion.p
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {dobError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                  {!formData.dateOfBirth && user?.profile?.age && (
                    <p className="text-[11px] text-amber-400/80 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 inline flex-shrink-0" />
                      Please select your Date of Birth to replace legacy estimated age ({user.profile.age}).
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Gender, Height & Weight */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                  >
                    <option value="male" className="bg-navy">Male</option>
                    <option value="female" className="bg-navy">Female</option>
                    <option value="other" className="bg-navy">Other</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                      Height
                    </label>
                    <div className="flex bg-navy-light/60 p-0.5 rounded-lg border border-gold/20 shadow-inner">
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('cm')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          formData.heightUnit === 'cm'
                            ? 'bg-gold text-navy shadow-md font-extrabold'
                            : 'text-snow-dim hover:text-snow'
                        }`}
                      >
                        cm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('ft_in')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          formData.heightUnit === 'ft_in'
                            ? 'bg-gold text-navy shadow-md font-extrabold'
                            : 'text-snow-dim hover:text-snow'
                        }`}
                      >
                        ft + in
                      </button>
                    </div>
                  </div>
                  {formData.heightUnit === 'ft_in' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <input
                          type="number"
                          name="heightFeet"
                          min="3"
                          max="8"
                          value={formData.heightFeet}
                          onChange={handleInputChange}
                          onBlur={handleHeightBlur}
                          className={`w-full glass-input pl-3 pr-8 py-3 rounded-lg text-snow text-sm focus:outline-none ${heightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                          placeholder="5"
                          required
                        />
                        <span className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-xs text-snow-dim font-bold pointer-events-none">
                          ft
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          name="heightInches"
                          min="0"
                          max="11.9"
                          step="0.1"
                          value={formData.heightInches}
                          onChange={handleInputChange}
                          onBlur={handleHeightBlur}
                          className={`w-full glass-input pl-3 pr-8 py-3 rounded-lg text-snow text-sm focus:outline-none ${heightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                          placeholder="7"
                        />
                        <span className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-xs text-snow-dim font-bold pointer-events-none">
                          in
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <input
                        type="number"
                        name="height"
                        min="100"
                        max="250"
                        value={formData.height}
                        onChange={handleInputChange}
                        onBlur={handleHeightBlur}
                        className={`w-full glass-input pl-4 pr-12 py-3 rounded-lg text-snow text-sm focus:outline-none ${heightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                        placeholder="e.g. 175"
                        required
                      />
                      <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-snow-dim font-bold pointer-events-none">
                        cm
                      </span>
                    </div>
                  )}
                  <AnimatePresence>
                    {heightError && (
                      <motion.p
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {heightError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                      Weight
                    </label>
                    <div className="flex bg-navy-light/60 p-0.5 rounded-lg border border-gold/20 shadow-inner">
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('kg')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          formData.weightUnit === 'kg'
                            ? 'bg-gold text-navy shadow-md font-extrabold'
                            : 'text-snow-dim hover:text-snow'
                        }`}
                      >
                        kg
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('lbs')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          formData.weightUnit === 'lbs'
                            ? 'bg-gold text-navy shadow-md font-extrabold'
                            : 'text-snow-dim hover:text-snow'
                        }`}
                      >
                        lbs
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      name={formData.weightUnit === 'lbs' ? 'weightLbs' : 'weight'}
                      min={formData.weightUnit === 'lbs' ? '44' : '20'}
                      max={formData.weightUnit === 'lbs' ? '660' : '300'}
                      step="0.1"
                      value={formData.weightUnit === 'lbs' ? formData.weightLbs : formData.weight}
                      onChange={handleInputChange}
                      onBlur={handleWeightBlur}
                      className={`w-full glass-input pl-4 pr-12 py-3 rounded-lg text-snow text-sm focus:outline-none ${weightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                      placeholder={formData.weightUnit === 'lbs' ? 'e.g. 154' : 'e.g. 70'}
                      required
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-snow-dim font-bold pointer-events-none">
                      {formData.weightUnit === 'lbs' ? 'lbs' : 'kg'}
                    </span>
                  </div>
                  <AnimatePresence>
                    {weightError && (
                      <motion.p
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {weightError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Row 3: Activity Level & Goal */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Activity Level
                  </label>
                  <select
                    name="activityLevel"
                    value={formData.activityLevel}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                  >
                    <option value="sedentary" className="bg-navy">Sedentary (No exercise)</option>
                    <option value="lightly_active" className="bg-navy">Lightly Active (1-3 days/wk)</option>
                    <option value="moderately_active" className="bg-navy">Moderately Active (3-5 days/wk)</option>
                    <option value="very_active" className="bg-navy">Very Active (6-7 days/wk)</option>
                    <option value="extra_active" className="bg-navy">Extra Active (Twice daily)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Fitness Goal
                  </label>
                  <select
                    name="fitnessGoal"
                    value={formData.fitnessGoal}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                  >
                    <option value="fat_loss" className="bg-navy">Fat Loss (Deficit)</option>
                    <option value="muscle_gain" className="bg-navy">Muscle Gain (Surplus)</option>
                    <option value="recomposition" className="bg-navy">Body Recomposition</option>
                    <option value="general_health" className="bg-navy">General Health & Fitness</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Diet preference & Experience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Diet Preference
                  </label>
                  <select
                    name="dietPreference"
                    value={formData.dietPreference}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                  >
                    <option value="veg" className="bg-navy">Vegetarian</option>
                    <option value="vegan" className="bg-navy">Vegan</option>
                    <option value="eggetarian" className="bg-navy">Eggetarian</option>
                    <option value="non-veg" className="bg-navy">Non-Vegetarian</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Workout Experience
                  </label>
                  <select
                    name="experienceLevel"
                    value={formData.experienceLevel}
                    onChange={handleInputChange}
                    className="w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                  >
                    <option value="beginner" className="bg-navy">Beginner</option>
                    <option value="intermediate" className="bg-navy">Intermediate</option>
                    <option value="advanced" className="bg-navy">Advanced</option>
                  </select>
                </div>
              </div>

              {/* Rest Days Settings */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Number of Rest Days */}
                  <div className="lg:col-span-5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                      Number of Rest Days
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[1, 2, 3, 4].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => {
                            setFormData(prev => {
                              const newPreferred = prev.preferredRestDays.slice(0, count);
                              return {
                                ...prev,
                                restDaysCount: count,
                                preferredRestDays: newPreferred
                              };
                            });
                          }}
                          className={`py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                            formData.restDaysCount === count
                              ? 'bg-gold border-gold text-navy shadow-md shadow-gold/10'
                              : 'bg-navy-light/40 border-gold/10 hover:border-gold/30 text-snow-dim'
                          }`}
                        >
                          {count} {count === 1 ? 'Day' : 'Days'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Preferred Rest Days */}
                  <div className="lg:col-span-7">
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                        Preferred Rest Days
                      </label>
                      <span className="text-xs text-gold font-bold">
                        {formData.preferredRestDays.length} / {formData.restDaysCount} selected
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = formData.preferredRestDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              setFormData(prev => {
                                const isSelected = prev.preferredRestDays.includes(day);
                                if (isSelected) {
                                  return {
                                    ...prev,
                                    preferredRestDays: prev.preferredRestDays.filter(d => d !== day)
                                  };
                                } else {
                                  if (prev.preferredRestDays.length >= prev.restDaysCount) {
                                    return prev;
                                  }
                                  return {
                                    ...prev,
                                    preferredRestDays: [...prev.preferredRestDays, day]
                                  };
                                }
                              });
                            }}
                            className={`py-2.5 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition-all border text-center cursor-pointer ${
                              isSelected
                                ? 'bg-gold/20 border-gold text-gold shadow-md shadow-gold/10'
                                : 'bg-navy-light/40 border-gold/10 hover:border-gold/30 text-snow-dim'
                            }`}
                          >
                            {day.substring(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Supplements Toggle option */}
              <div className="flex items-center gap-3 bg-navy-light/20 p-4 rounded-xl border border-gold/10">
                <input
                  type="checkbox"
                  name="includeSupplements"
                  id="includeSupplements"
                  checked={formData.includeSupplements}
                  onChange={(e) => setFormData(prev => ({ ...prev, includeSupplements: e.target.checked }))}
                  className="w-4 h-4 rounded text-gold bg-navy border-gold/25 focus:ring-gold cursor-pointer"
                />
                <label htmlFor="includeSupplements" className="text-xs font-semibold text-snow cursor-pointer select-none">
                  Include supplements (like whey protein) in meal suggestions
                </label>
              </div>

              {/* Medical Conditions Selector */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                  Medical Conditions
                </label>
                <div className="flex flex-wrap gap-2 items-center p-4 bg-navy-light/20 rounded-xl border border-gold/10 min-h-[58px]">
                  {formData.medicalConditions.length === 0 ? (
                    <span className="text-xs text-snow-dim">No medical conditions selected</span>
                  ) : (
                    formData.medicalConditions.map(key => {
                      const label = getConditionLabel(key);
                      return (
                        <span key={key} className="flex items-center gap-1.5 bg-gold/10 border border-gold/20 text-gold py-1 px-2.5 rounded-full text-xs font-semibold">
                          {label}
                          <button
                            type="button"
                            onClick={() => handleRemoveCondition(key)}
                            className="hover:text-snow text-gold/60 transition-colors"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-1 bg-gold/20 hover:bg-gold/30 text-gold py-1 px-3 rounded-full text-xs font-bold transition-colors ml-auto cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {formData.medicalConditions.length === 0 ? 'Add Conditions' : 'Add More'}
                  </button>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <BrandedLoader size="sm" theme="navy" className="!flex-row !gap-2" />
                    <span>Saving Changes...</span>
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </motion.button>
            </form>
          </motion.div>

          {/* Security Settings (Set/Change Password) */}
          <motion.div
            variants={{
              hidden: { opacity: 0, scale: 0.9, y: 20 },
              show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 120 } }
            }}
            className="glass-panel p-6 rounded-2xl border border-gold/15"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-gold/10 text-gold rounded-lg">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-snow">
                {user?.linkedAuthProviders?.length === 1 && user?.linkedAuthProviders[0] === 'google' 
                  ? 'Set Password' 
                  : 'Change Password'}
              </h3>
            </div>

            {passwordSuccess && (
              <div className="bg-emerald-950/40 text-emerald-200 border border-emerald-500/20 p-3 rounded-lg text-xs mb-4 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="leading-relaxed">{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="bg-red-950/40 text-red-200 border border-red-500/20 p-3 rounded-lg text-xs mb-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500 shrink-0"></span>
                <span className="leading-relaxed">{passwordError}</span>
              </div>
            )}

            {!user?.hasPassword && (
              <div className="bg-gold/10 border border-gold/20 text-snow p-3.5 rounded-xl text-xs mb-4 flex gap-2.5">
                <AlertCircle className="h-4.5 w-4.5 text-gold shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Tip: Enable email login to secure your account and log in using either Google or your email.
                </span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {!(user?.linkedAuthProviders?.length === 1 && user?.linkedAuthProviders[0] === 'google') && (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                      className="w-full bg-navy-light/20 border border-gold/10 focus:border-gold/30 rounded-lg pl-3 pr-10 py-2 text-xs text-snow focus:outline-none"
                      placeholder="Enter current password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-snow-dim hover:text-snow cursor-pointer"
                    >
                      {showCurrentPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={passwordData.newPassword}
                    onChange={(e) => setFormData ? setPasswordData(prev => ({ ...prev, newPassword: e.target.value })) : null}
                    className="w-full bg-navy-light/20 border border-gold/10 focus:border-gold/30 rounded-lg pl-3 pr-10 py-2 text-xs text-snow focus:outline-none"
                    placeholder="At least 8 characters, with letters & numbers"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-snow-dim hover:text-snow cursor-pointer"
                  >
                    {showNewPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    className="w-full bg-navy-light/20 border border-gold/10 focus:border-gold/30 rounded-lg px-3 py-2 text-xs text-snow focus:outline-none"
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-snow-dim hover:text-snow cursor-pointer"
                  >
                    {showConfirmPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={passwordLoading}
                className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 rounded-lg text-xs tracking-wider uppercase transition-colors flex justify-center items-center gap-2 shadow-lg cursor-pointer"
              >
                {passwordLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (user?.linkedAuthProviders?.length === 1 && user?.linkedAuthProviders[0] === 'google') ? (
                  'Set Password'
                ) : (
                  'Change Password'
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Health Metrics & Target Card */}
        <motion.div
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.1 }
            }
          }}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          <motion.div
            variants={{
              hidden: { opacity: 0, scale: 0.9, y: 20 },
              show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 120 } }
            }}
            className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gold/10 text-gold rounded-lg">
                  <Calculator className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-snow">Health Metrics</h3>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-navy-light/45 rounded-xl border border-gold/5">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-gold" />
                    <span className="text-sm text-snow-dim font-medium">BMI</span>
                  </div>
                  <span className="text-lg font-extrabold text-snow">{metrics.bmi || '--'}</span>
                </div>

                <div className="flex justify-between items-center p-3 bg-navy-light/45 rounded-xl border border-gold/5">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-gold" />
                    <span className="text-sm text-snow-dim font-medium">BMR</span>
                  </div>
                  <span className="text-lg font-extrabold text-snow">{metrics.bmr ? `${metrics.bmr} kcal` : '--'}</span>
                </div>

                <div className="flex justify-between items-center p-3 bg-navy-light/45 rounded-xl border border-gold/5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-gold" />
                    <span className="text-sm text-snow-dim font-medium">TDEE</span>
                  </div>
                  <span className="text-lg font-extrabold text-snow">{metrics.tdee ? `${metrics.tdee} kcal` : '--'}</span>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={{
              hidden: { opacity: 0, scale: 0.9, y: 20 },
              show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 120 } }
            }}
            className="glass-panel p-6 rounded-2xl border border-gold/15"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-gold/10 text-gold rounded-lg">
                <Apple className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-snow">Nutrition Targets</h3>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-navy-light/45 rounded-xl border border-gold/5 flex justify-between items-center">
                <span className="text-sm text-snow-dim font-medium">Calories</span>
                <span className="text-md font-extrabold text-gold">{targets.calories ? `${targets.calories} kcal` : '--'}</span>
              </div>
              <div className="p-3 bg-navy-light/45 rounded-xl border border-gold/5 flex justify-between items-center">
                <span className="text-sm text-snow-dim font-medium">Protein</span>
                <span className="text-md font-extrabold text-snow">{targets.protein ? `${targets.protein}g` : '--'}</span>
              </div>
              <div className="p-3 bg-navy-light/45 rounded-xl border border-gold/5 flex justify-between items-center">
                <span className="text-sm text-snow-dim font-medium">Carbohydrates</span>
                <span className="text-md font-extrabold text-snow">{targets.carbs ? `${targets.carbs}g` : '--'}</span>
              </div>
              <div className="p-3 bg-navy-light/45 rounded-xl border border-gold/5 flex justify-between items-center">
                <span className="text-sm text-snow-dim font-medium">Fats</span>
                <span className="text-md font-extrabold text-snow">{targets.fat ? `${targets.fat}g` : '--'}</span>
              </div>
              <div className="p-3 bg-navy-light/45 rounded-xl border border-gold/5 flex justify-between items-center">
                <span className="text-sm text-snow-dim font-medium">Fiber</span>
                <span className="text-md font-extrabold text-snow">{targets.fiber ? `${targets.fiber}g` : '--'}</span>
              </div>
            </div>
          </motion.div>

          {/* Glossary / Terms Explanation Card */}
          <motion.div
            variants={{
              hidden: { opacity: 0, scale: 0.9, y: 20 },
              show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 120 } }
            }}
            className="glass-panel p-6 rounded-2xl border border-gold/15 flex flex-col justify-between min-h-[350px]"
          >
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="p-2 bg-gold/10 text-gold rounded-lg">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-snow">Health Glossary</h3>
              </div>

              <div className="space-y-1">
                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold uppercase text-gold tracking-wide">
                    📏 BMI (Body Mass Index)
                  </h4>
                  <p className="text-[11px] text-snow-dim leading-relaxed">
                    A quick index relating your weight to height to indicate broad health categories (Normal, Overweight, etc.), helping monitor overall body composition.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold uppercase text-sky-400 tracking-wide">
                    🔥 BMR (Basal Metabolic Rate)
                  </h4>
                  <p className="text-[11px] text-snow-dim leading-relaxed">
                    The baseline calorie requirement your body needs to survive at complete rest. It fuels vital physiological functions like breathing and blood circulation.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold uppercase text-emerald-400 tracking-wide">
                    ⚡ TDEE (Total Daily Energy Expenditure)
                  </h4>
                  <p className="text-[11px] text-snow-dim leading-relaxed">
                    The total energy burned daily (BMR + physical activity level). This serves as your benchmark weight maintenance calorie target.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold uppercase text-amber-500 tracking-wide">
                    💪 Protein Target
                  </h4>
                  <p className="text-[11px] text-snow-dim leading-relaxed">
                    The essential macronutrient requirement needed to support lean muscle tissue repair, optimize metabolic function, and accelerate post-exercise recovery.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gold/10 text-[10px] text-snow-dim italic">
              Targets are dynamically updated on changes to weight, height, or goals.
            </div>
          </motion.div>

        </motion.div>
      </div>

      {/* Dedicated League Details Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/80 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 md:p-8 backdrop-blur-xl shadow-xl dark:shadow-2xl space-y-6 overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Trophy size={22} />
            </div>
            <div>
              <span className="text-xs uppercase font-extrabold text-amber-600 dark:text-amber-400 tracking-wider">Yearly League Progression</span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">League Status & Tier Details</h3>
            </div>
          </div>
          <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Season {leagueStatus?.seasonYear || new Date().getFullYear()}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Badge & Core Metrics */}
          <div className="lg:col-span-5 flex flex-col items-center text-center gap-4 min-w-0 w-full">
            <LeagueBadge
              league={leagueStatus?.currentLeague}
              xp={leagueStatus?.currentXP || 0}
              stars={leagueStatus?.stars || 0}
              size="xl"
              showLevelTag={false}
              onClick={() => setShowShowcaseModal(true)}
            />
            <div className="space-y-1 min-w-0 w-full">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">ACTIVE TIER</span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <h4 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                  {typeof leagueStatus?.currentLeague === 'object' ? leagueStatus.currentLeague.name : (leagueStatus?.currentLeague || 'Rookie I')}
                </h4>
                {(leagueStatus?.stars || 0) > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-500 dark:text-amber-400 text-xs font-extrabold shadow-sm">
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                    x{leagueStatus.stars}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-amber-600 dark:text-amber-400 font-bold">{leagueStatus?.currentXP || 0} Total XP Earned</p>

              <div className="pt-2 space-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <div>Highest League: <strong className="text-slate-900 dark:text-white">{typeof leagueStatus?.highestLeague === 'object' ? leagueStatus.highestLeague.name : (leagueStatus?.highestLeague || 'Rookie I')}</strong></div>
                <div>Highest XP: <strong className="text-emerald-600 dark:text-emerald-400">{leagueStatus?.highestXP || 0} XP</strong></div>
              </div>
            </div>
          </div>

          {/* Right: XP Progress Bar & Tier Benefits */}
          <div className="lg:col-span-7 space-y-4">
            <XpProgressBar
              currentXP={leagueStatus?.currentXP || 0}
              currentLeague={leagueStatus?.currentLeague}
              nextLeague={leagueStatus?.nextLeague}
              remainingXP={leagueStatus?.remainingXP || 0}
              progressPercentage={leagueProgress?.progressPercentage || 0}
            />

            <BadgeShowcaseModal
              isOpen={showShowcaseModal}
              onClose={() => setShowShowcaseModal(false)}
              onComplete={() => {
                setShowShowcaseModal(false);
                setShowRoadmapModal(true);
              }}
              league={leagueStatus?.currentLeague}
              currentXP={leagueStatus?.currentXP || 0}
              stars={leagueStatus?.stars || 0}
            />

            <LeagueRoadmap
              isOpen={showRoadmapModal}
              onClose={() => setShowRoadmapModal(false)}
              currentXP={leagueStatus?.currentXP || 0}
              currentLeagueId={typeof leagueStatus?.currentLeague === 'object' ? leagueStatus.currentLeague.id : 'rookie_1'}
            />

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
              <h5 className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>Current Tier Description & Benefits</span>
              </h5>
              <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                {typeof leagueStatus?.currentLeague === 'object'
                  ? (leagueStatus.currentLeague.description || 'Log workouts, meals, and water daily to progress through 23 league tiers.')
                  : 'Log workouts, meals, and water daily to progress through 23 league tiers.'}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Achievement Showcase */}
      <AchievementShowcase
        stats={leagueStats || {}}
        currentXP={leagueStatus?.currentXP || 0}
      />

      {/* Searchable Modal for Medical Conditions */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel w-full max-w-lg rounded-2xl border border-gold/20 overflow-hidden flex flex-col max-h-[85vh] overscroll-contain shadow-2xl"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-gold/10 flex justify-between items-center bg-navy/55">
                <div>
                  <h3 className="text-lg font-bold text-snow">Select Medical Conditions</h3>
                  <p className="text-xs text-snow-dim mt-0.5">Select all conditions that apply to you</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1.5 rounded-lg bg-navy-light/50 border border-gold/10 text-snow-dim hover:text-snow transition-colors cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-4 border-b border-gold/10 bg-navy/20">
                <div className="relative">
                  <Search className="absolute left-3 inset-y-0 my-auto h-4 w-4 text-snow-dim" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search conditions (e.g. Diabetes, Allergy)..."
                    className="w-full bg-navy-light/45 border border-gold/10 focus:border-gold/30 rounded-lg pl-9 pr-4 py-2 text-sm text-snow placeholder-snow-dim/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Conditions List */}
              <div className="p-5 overflow-y-auto space-y-6 flex-1 max-h-[50vh]">
                {Object.entries(CONDITION_CATEGORIES).map(([category, items]) => {
                  const filteredItems = items.filter(item =>
                    item.label.toLowerCase().includes(searchTerm.toLowerCase())
                  );
                  if (filteredItems.length === 0) return null;

                  return (
                    <div key={category} className="space-y-2">
                      <h4 className="text-xs font-bold text-gold uppercase tracking-wider">{category}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {filteredItems.map(item => {
                          const isSelected = item.key === 'other' ? false : formData.medicalConditions.includes(item.key);
                          return (
                            <div key={item.key} className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.key === 'other') return; // Handled by input below
                                  setFormData(prev => {
                                    const exists = prev.medicalConditions.includes(item.key);
                                    const updated = exists
                                      ? prev.medicalConditions.filter(c => c !== item.key)
                                      : [...prev.medicalConditions, item.key];
                                    return { ...prev, medicalConditions: updated };
                                  });
                                }}
                                className={`flex items-center justify-between p-3 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-gold/15 border-gold text-gold shadow-md shadow-gold/5'
                                    : 'bg-navy-light/20 border-gold/10 hover:border-gold/35 text-snow-dim hover:text-snow'
                                }`}
                              >
                                <span>{item.label}</span>
                                {isSelected && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse"></span>
                                )}
                              </button>
                              
                              {item.key === 'other' && (
                                <div className="flex gap-2 p-2 bg-navy-light/10 rounded-xl border border-gold/10">
                                  <input
                                    type="text"
                                    placeholder="e.g. Thyroid, Asthma"
                                    value={customCondition}
                                    onChange={(e) => setCustomCondition(e.target.value)}
                                    className="flex-1 bg-navy/60 border border-gold/15 focus:border-gold/35 rounded-lg px-3 py-1.5 text-xs text-snow focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (customCondition.trim()) {
                                        setFormData(prev => ({
                                          ...prev,
                                          medicalConditions: [...prev.medicalConditions, `other:${customCondition.trim()}`]
                                        }));
                                        setCustomCondition('');
                                        setShowModal(false);
                                      }
                                    }}
                                    className="bg-gold hover:bg-gold-hover text-navy font-bold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                                  >
                                    Add
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-gold/10 bg-navy/55 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 px-6 rounded-lg text-xs tracking-wider transition-colors shadow-lg cursor-pointer"
                >
                  Save Conditions
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profile;
