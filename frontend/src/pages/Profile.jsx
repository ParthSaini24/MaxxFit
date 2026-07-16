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
  AlertCircle
} from 'lucide-react';
import api from '../services/api';
import { validateWeightVal, validateAgeVal, validateHeightVal } from '../utils/validation';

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
    includeSupplements: user?.profile?.includeSupplements !== false
  });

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
        {/* Profile Edit Form */}
        <div className="lg:col-span-2">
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

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10"
              >
                {loading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </motion.button>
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
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
