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
  EyeOff
} from 'lucide-react';
import BrandedLoader from '../components/BrandedLoader';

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
import api from '../services/api';
import { validateWeightVal, validateAgeVal, validateHeightVal, validatePasswordVal } from '../utils/validation';

const Profile = () => {
  const { user, reloadUser } = useAuth();

  const [formData, setFormData] = useState({
    name: user?.profile?.name || '',
    age: user?.profile?.age || '',
    gender: user?.profile?.gender || 'male',
    height: user?.profile?.height || '',
    weight: user?.profile?.weight || '',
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
  const [searchTerm, setSearchTerm] = useState('');
  const [customCondition, setCustomCondition] = useState('');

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

  const [ageError, setAgeError] = useState('');
  const [heightError, setHeightError] = useState('');
  const [weightError, setWeightError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear validation error when editing
    if (name === 'age') setAgeError('');
    if (name === 'height') setHeightError('');
    if (name === 'weight') setWeightError('');
  };

  const handleAgeBlur = () => {
    setAgeError(validateAgeVal(formData.age));
  };

  const handleHeightBlur = () => {
    setHeightError(validateHeightVal(formData.height));
  };

  const handleWeightBlur = () => {
    setWeightError(validateWeightVal(formData.weight));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    
    let hasError = false;

    // Validate Age
    const ageErr = validateAgeVal(formData.age);
    if (ageErr) {
      setAgeError(ageErr);
      hasError = true;
    } else {
      setAgeError('');
    }

    // Validate Height
    const heightErr = validateHeightVal(formData.height);
    if (heightErr) {
      setHeightError(heightErr);
      hasError = true;
    } else {
      setHeightError('');
    }

    // Validate Weight
    const weightErr = validateWeightVal(formData.weight);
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

    try {
      const res = await api.put('/profile', formData);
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Edit Form Column */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-6 md:p-8 rounded-2xl shadow-xl border border-gold/15"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-gold/10 text-gold rounded-lg">
                <User className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-snow">Edit Profile Details</h3>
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
              {/* Row 1: Name & Age */}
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Age
                  </label>
                  <input
                    type="number"
                    name="age"
                    min="16"
                    max="100"
                    value={formData.age}
                    onChange={handleInputChange}
                    onBlur={handleAgeBlur}
                    className={`w-full glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none ${ageError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                    placeholder="e.g. 25"
                    required
                  />
                  <AnimatePresence>
                    {ageError && (
                      <motion.p
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {ageError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Row 2: Height & Weight */}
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Height (cm)
                  </label>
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
                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-snow-dim font-bold">
                      cm
                    </span>
                  </div>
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Weight (kg)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="weight"
                      min="20"
                      max="300"
                      value={formData.weight}
                      onChange={handleInputChange}
                      onBlur={handleWeightBlur}
                      className={`w-full glass-input pl-4 pr-12 py-3 rounded-lg text-snow text-sm focus:outline-none ${weightError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                      placeholder="e.g. 70"
                      required
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-snow-dim font-bold">
                      kg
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Number of Rest Days
                  </label>
                  <div className="grid grid-cols-4 gap-3">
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
                        className={`py-3 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                          formData.restDaysCount === count
                            ? 'bg-gold border-gold text-navy shadow-md shadow-gold/10'
                            : 'bg-navy-light/40 border-gold/10 hover:border-gold/30 text-snow-dim'
                        }`}
                      >
                        {count} Day{count > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                      Preferred Rest Days
                    </label>
                    <span className="text-xs text-gold font-bold">
                      {formData.preferredRestDays.length} / {formData.restDaysCount} selected
                    </span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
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
                          className={`py-2 px-1 rounded-lg text-[10px] font-extrabold transition-all border text-center ${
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

      {/* Searchable Modal for Medical Conditions */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel w-full max-w-lg rounded-2xl border border-gold/20 overflow-hidden flex flex-col max-h-[85vh] shadow-2xl"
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
