import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Ruler, Scale, Activity, Flame, ChevronRight, ChevronLeft, Award, Apple, AlertCircle, Plus, Search, X } from 'lucide-react';
import api from '../services/api';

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
import { validateWeightVal, validateDOBVal, calculateAge, validateHeightVal, cmToFeetInches, feetInchesToCm, kgToLbs, lbsToKg } from '../utils/validation';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

const Onboarding = () => {
  const { user, reloadUser } = useAuth();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [formData, setFormData] = useState({
    name: user?.profile?.name || user?.name || '',
    dateOfBirth: user?.profile?.dateOfBirth ? new Date(user.profile.dateOfBirth).toISOString().split('T')[0] : '',
    gender: 'male',
    heightUnit: user?.profile?.heightUnit || (user?.profile?.unitSystem === 'imperial' ? 'ft_in' : 'cm'),
    weightUnit: user?.profile?.weightUnit || (user?.profile?.unitSystem === 'imperial' ? 'lbs' : 'kg'),
    height: '',
    weight: '',
    heightFeet: '',
    heightInches: '',
    weightLbs: '',
    activityLevel: 'moderately_active',
    fitnessGoal: 'fat_loss',
    dietPreference: 'non-veg',
    experienceLevel: 'beginner',
    includeSupplements: true,
    medicalConditions: [],
    restDaysCount: 2,
    preferredRestDays: ['Saturday', 'Sunday'],
    hasSetRestDays: false
  });

  // Pre-fill name when user profile is loaded from Google OAuth
  useEffect(() => {
    const profileName = user?.profile?.name || user?.name || '';
    if (profileName && !formData.name) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || profileName
      }));
    }
  }, [user]);
  
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customCondition, setCustomCondition] = useState('');

  useBodyScrollLock(showModal);

  const getConditionLabel = (key) => {
    const list = {
      type_2_diabetes: 'Type 2 Diabetes',
      prediabetes: 'Prediabetes',
      hypertension: 'Hypertension',
      high_cholesterol: 'High Cholesterol',
      hypothyroidism: 'Hypothyroidism',
      pcos_pcod: 'PCOS / PCOD',
      fatty_liver: 'Fatty Liver (NAFLD)',
      gerd_acid_reflux: 'GERD / Acid Reflux',
      uric_acid_gout: 'High Uric Acid / Gout',
      celiac_gluten_sensitivity: 'Celiac / Gluten Sensitivity',
      ibs: 'IBS (Irritable Bowel Syndrome)',
      lactose_intolerance: 'Lactose Intolerance',
      asthma: 'Asthma / Respiratory',
      lower_back_pain: 'Lower Back Pain',
      knee_joint_pain: 'Knee / Joint Pain',
      chronic_kidney_disease: 'Chronic Kidney Disease',
      none: 'None / Healthy'
    };
    return list[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const handleRemoveCondition = (key) => {
    setFormData(prev => ({
      ...prev,
      medicalConditions: prev.medicalConditions.filter(c => c !== key)
    }));
  };

  const handleRestDaysCountChange = (count) => {
    setError('');
    setFormData(prev => {
      const newPreferred = prev.preferredRestDays.slice(0, count);
      return {
        ...prev,
        restDaysCount: count,
        preferredRestDays: newPreferred
      };
    });
  };

  const handleToggleRestDay = (day) => {
    setError('');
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
  };
  
  const [nameError, setNameError] = useState('');
  const [dobError, setDobError] = useState('');
  const [heightError, setHeightError] = useState('');
  const [weightError, setWeightError] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
    if (name === 'name') setNameError('');
    if (name === 'dateOfBirth') setDobError('');
    if (name === 'height' || name === 'heightFeet' || name === 'heightInches') setHeightError('');
    if (name === 'weight' || name === 'weightLbs') setWeightError('');
  };

  const handleHeightUnitChange = (newUnit) => {
    if (newUnit === formData.heightUnit) return;

    setError('');
    setHeightError('');

    if (newUnit === 'ft_in') {
      // Convert cm -> ft_in
      const cmVal = formData.height;
      const { feet, inches } = cmToFeetInches(cmVal);
      setFormData(prev => ({
        ...prev,
        heightUnit: 'ft_in',
        heightFeet: feet,
        heightInches: inches
      }));
    } else {
      // Convert ft_in -> cm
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

    setError('');
    setWeightError('');

    if (newUnit === 'lbs') {
      // Convert kg -> lbs
      const lbsVal = kgToLbs(formData.weight);
      setFormData(prev => ({
        ...prev,
        weightUnit: 'lbs',
        weightLbs: lbsVal ? String(lbsVal) : ''
      }));
    } else {
      // Convert lbs -> kg
      const kgVal = lbsToKg(formData.weightLbs);
      setFormData(prev => ({
        ...prev,
        weightUnit: 'kg',
        weight: kgVal ? String(kgVal) : ''
      }));
    }
  };

  const validateName = () => {
    if (!formData.name.trim()) {
      setNameError('Name is required');
      return false;
    }
    setNameError('');
    return true;
  };

  const validateDOB = () => {
    const err = validateDOBVal(formData.dateOfBirth);
    setDobError(err);
    return !err;
  };

  const validateHeight = () => {
    const err = validateHeightVal(
      formData.height,
      formData.heightUnit,
      { feet: formData.heightFeet, inches: formData.heightInches }
    );
    setHeightError(err);
    return !err;
  };

  const validateWeight = () => {
    const val = formData.weightUnit === 'lbs' ? formData.weightLbs : formData.weight;
    const err = validateWeightVal(val, formData.weightUnit);
    setWeightError(err);
    return !err;
  };

  const nextStep = () => {
    setError('');
    let isValid = true;
    
    if (step === 1) {
      const isNameValid = validateName();
      const isDobValid = validateDOB();
      isValid = isNameValid && isDobValid;
    } else if (step === 2) {
      const isHeightValid = validateHeight();
      const isWeightValid = validateWeight();
      isValid = isHeightValid && isWeightValid;
    } else if (step === 3) {
      if (formData.preferredRestDays.length !== formData.restDaysCount) {
        setError(`Please select exactly ${formData.restDaysCount} rest day${formData.restDaysCount > 1 ? 's' : ''}.`);
        return;
      }
    }
    
    if (!isValid) return;
    
    setDirection(1);
    setStep(prev => prev + 1);
  };

  const prevStep = () => {
    setError('');
    setDirection(-1);
    setStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    setError('');
    
    // Validate everything just in case
    const isNameValid = validateName();
    const isDobValid = validateDOB();
    const isHeightValid = validateHeight();
    const isWeightValid = validateWeight();
    const isRestDaysValid = formData.preferredRestDays.length === formData.restDaysCount;
    
    if (!isNameValid || !isDobValid || !isHeightValid || !isWeightValid || !isRestDaysValid) {
      // Find the first step that has errors and go to it
      if (!isNameValid || !isDobValid) {
        setDirection(-1);
        setStep(1);
      } else if (!isHeightValid || !isWeightValid) {
        setDirection(-1);
        setStep(2);
      } else if (!isRestDaysValid) {
        setDirection(-1);
        setStep(3);
        setError(`Please select exactly ${formData.restDaysCount} rest day${formData.restDaysCount > 1 ? 's' : ''}.`);
      }
      return;
    }

    setLoading(true);
    setError('');

    let normalizedHeight = Number(formData.height);
    let normalizedWeight = Number(formData.weight);

    if (formData.heightUnit === 'ft_in') {
      normalizedHeight = feetInchesToCm(formData.heightFeet, formData.heightInches);
    }
    if (formData.weightUnit === 'lbs') {
      normalizedWeight = lbsToKg(formData.weightLbs);
    }

    const payload = {
      name: formData.name.trim(),
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      heightUnit: formData.heightUnit,
      weightUnit: formData.weightUnit,
      height: normalizedHeight,
      weight: normalizedWeight,
      activityLevel: formData.activityLevel,
      fitnessGoal: formData.fitnessGoal,
      dietPreference: formData.dietPreference,
      experienceLevel: formData.experienceLevel,
      includeSupplements: formData.includeSupplements,
      medicalConditions: formData.medicalConditions,
      restDaysCount: formData.restDaysCount,
      preferredRestDays: formData.preferredRestDays
    };

    try {
      const res = await api.put('/profile', payload);
      if (res.data.success) {
        await reloadUser();
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  const stepVariants = {
    hidden: (direction) => ({
      opacity: 0,
      x: direction > 0 ? 100 : -100
    }),
    visible: { opacity: 1, x: 0 },
    exit: (direction) => ({
      opacity: 0,
      x: direction > 0 ? -100 : 100
    })
  };

  return (
    <div className="min-h-screen bg-navy text-snow flex flex-col justify-between relative overflow-hidden">
      {/* Dynamic Ambient Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gold/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      {/* Top Navigation / Progress */}
      <header className="p-4 sm:p-6 flex items-center justify-between z-10 border-b border-gold/10">
        <div className="flex items-center gap-2">
          <Flame className="h-6 w-6 sm:h-7 sm:w-7 text-gold" />
          <span className="text-lg sm:text-xl font-black tracking-wider uppercase bg-gradient-to-r from-gold to-gold-hover bg-clip-text text-transparent">
            MaxxFit
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-snow-dim tracking-wider">Step {step} of 4</span>
          <div className="w-16 sm:w-24 h-1.5 bg-navy-light/40 rounded-full overflow-hidden border border-gold/10">
            <motion.div 
              className="h-full bg-gold rounded-full"
              initial={{ width: '25%' }}
              animate={{ width: `${(step / 4) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </header>

      {/* Main Form Body */}
      <main className="flex-1 flex items-center justify-center p-3 sm:p-4 z-10">
        <div className="w-full max-w-xl">
          <motion.div 
            layout
            className="glass-panel p-5 sm:p-8 md:p-10 rounded-2xl shadow-2xl relative"
          >
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-red-950/40 border border-red-500/20 text-red-200 p-3 rounded-lg text-sm mb-6 flex items-center gap-2"
                >
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" custom={direction}>
              {step === 1 && (
              <motion.div
                key="step1"
                custom={direction}
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                transition={{ duration: 0.3 }}
                className="space-y-4 sm:space-y-6"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-gold/10 text-gold rounded-lg"><User className="h-6 w-6" /></div>
                  <h3 className="text-xl font-bold text-snow">Tell us about yourself</h3>
                </div>

                <div className="space-y-4">
                  {/* Name Input */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      onBlur={validateName}
                      className={`w-full glass-input px-4 py-2.5 sm:py-3 rounded-lg text-snow text-sm focus:outline-none ${
                        nameError ? 'border-red-500/50 focus:border-red-500' : ''
                      }`}
                      placeholder="e.g. John Doe"
                      required
                    />
                    <AnimatePresence>
                      {nameError && (
                        <motion.p
                          initial={{ opacity: 0, height: 0, marginTop: 0 }}
                          animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                          exit={{ opacity: 0, height: 0, marginTop: 0 }}
                          transition={{ duration: 0.2 }}
                          className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          {nameError}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Date of Birth Input */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Date of Birth</label>
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleInputChange}
                        onBlur={validateDOB}
                        max={new Date().toISOString().split('T')[0]}
                        className={`w-full glass-input px-4 py-2.5 sm:py-3 rounded-lg text-snow text-sm focus:outline-none ${
                          dobError ? 'border-red-500/50 focus:border-red-500' : ''
                        }`}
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
                    </div>

                    {/* Gender Select */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Biological Gender</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        className="w-full glass-input px-4 py-2.5 sm:py-3 rounded-lg text-snow text-sm focus:outline-none"
                      >
                        <option value="male" className="bg-navy">Male</option>
                        <option value="female" className="bg-navy">Female</option>
                        <option value="other" className="bg-navy">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                custom={direction}
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                transition={{ duration: 0.3 }}
                className="space-y-5 sm:space-y-6"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-gold/10 text-gold rounded-lg"><Activity className="h-6 w-6" /></div>
                  <h3 className="text-xl font-bold text-snow">Your body metrics</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {/* Height Input */}
                  <div className="glass-panel p-4 rounded-2xl border border-gold/15 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-snow-dim flex items-center gap-1.5">
                        <Ruler className="h-3.5 w-3.5 text-gold" />
                        <span>Height</span>
                      </label>

                      {/* Height Unit Toggle */}
                      <div className="flex bg-navy-card/90 p-0.5 rounded-lg border border-gold/20 shadow-inner">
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
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="relative">
                          <input
                            type="number"
                            name="heightFeet"
                            value={formData.heightFeet}
                            onChange={handleInputChange}
                            onBlur={validateHeight}
                            min="3"
                            max="8"
                            className={`w-full glass-input pl-3 pr-8 py-2.5 sm:py-3 rounded-xl text-snow text-sm focus:outline-none ${
                              heightError ? 'border-red-500/50 focus:border-red-500' : ''
                            }`}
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
                            value={formData.heightInches}
                            onChange={handleInputChange}
                            onBlur={validateHeight}
                            min="0"
                            max="11.9"
                            step="0.1"
                            className={`w-full glass-input pl-3 pr-8 py-2.5 sm:py-3 rounded-xl text-snow text-sm focus:outline-none ${
                              heightError ? 'border-red-500/50 focus:border-red-500' : ''
                            }`}
                            placeholder="7"
                          />
                          <span className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-xs text-snow-dim font-bold pointer-events-none">
                            in
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative pt-1">
                        <input
                          type="number"
                          name="height"
                          value={formData.height}
                          onChange={handleInputChange}
                          onBlur={validateHeight}
                          min="100"
                          max="250"
                          className={`w-full glass-input pl-3 pr-10 py-2.5 sm:py-3 rounded-xl text-snow text-sm focus:outline-none ${
                            heightError ? 'border-red-500/50 focus:border-red-500' : ''
                          }`}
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
                          animate={{ opacity: 1, height: 'auto', marginTop: 6 }}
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

                  {/* Weight Input */}
                  <div className="glass-panel p-4 rounded-2xl border border-gold/15 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-snow-dim flex items-center gap-1.5">
                        <Scale className="h-3.5 w-3.5 text-gold" />
                        <span>Weight</span>
                      </label>

                      {/* Weight Unit Toggle */}
                      <div className="flex bg-navy-card/90 p-0.5 rounded-lg border border-gold/20 shadow-inner">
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

                    <div className="relative pt-1">
                      <input
                        type="number"
                        name={formData.weightUnit === 'lbs' ? 'weightLbs' : 'weight'}
                        value={formData.weightUnit === 'lbs' ? formData.weightLbs : formData.weight}
                        onChange={handleInputChange}
                        onBlur={validateWeight}
                        min={formData.weightUnit === 'lbs' ? '44' : '20'}
                        max={formData.weightUnit === 'lbs' ? '660' : '300'}
                        step="0.1"
                        className={`w-full glass-input pl-3 pr-10 py-2.5 sm:py-3 rounded-xl text-snow text-sm focus:outline-none ${
                          weightError ? 'border-red-500/50 focus:border-red-500' : ''
                        }`}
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
                          animate={{ opacity: 1, height: 'auto', marginTop: 6 }}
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
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                custom={direction}
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                transition={{ duration: 0.3 }}
                className="space-y-5 sm:space-y-6"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-gold/10 text-gold rounded-lg"><Award className="h-6 w-6" /></div>
                  <h3 className="text-xl font-bold text-snow">Lifestyle & Experience</h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Activity Level</label>
                  <select
                    name="activityLevel"
                    value={formData.activityLevel}
                    onChange={handleInputChange}
                    className="w-full glass-input px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-snow text-xs sm:text-sm focus:outline-none"
                  >
                    <option value="sedentary" className="bg-navy">Sedentary (Little to no exercise)</option>
                    <option value="lightly_active" className="bg-navy">Lightly Active (1-3 days/week exercise)</option>
                    <option value="moderately_active" className="bg-navy">Moderately Active (3-5 days/week intense exercise)</option>
                    <option value="very_active" className="bg-navy">Very Active (6-7 days/week heavy exercise)</option>
                    <option value="extra_active" className="bg-navy">Extra Active (Double daily training/physical job)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Workout Experience</label>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, experienceLevel: lvl }))}
                        className={`py-2.5 sm:py-3 px-1 sm:px-2 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider border transition-all text-center flex items-center justify-center ${
                          formData.experienceLevel === lvl
                            ? 'bg-gold border-gold text-navy shadow-md shadow-gold/10'
                            : 'bg-navy-light/40 border-gold/10 hover:border-gold/30 text-snow-dim'
                        }`}
                      >
                        <span className="truncate">{lvl}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Number of Rest Days</label>
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => handleRestDaysCountChange(count)}
                        className={`py-2 sm:py-2.5 px-1 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider border transition-all cursor-pointer text-center ${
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

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                      Preferred Rest Days
                    </label>
                    <span className="text-xs text-gold font-bold">
                      {formData.preferredRestDays.length} / {formData.restDaysCount} selected
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                      const isSelected = formData.preferredRestDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => handleToggleRestDay(day)}
                          className={`py-2 sm:py-2.5 px-0.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all border text-center cursor-pointer flex items-center justify-center ${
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
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                custom={direction}
                variants={stepVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                transition={{ duration: 0.3 }}
                className="space-y-5 sm:space-y-6"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-gold/10 text-gold rounded-lg"><Flame className="h-6 w-6" /></div>
                  <h3 className="text-xl font-bold text-snow">Goals & Nutrition</h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Fitness Goal</label>
                  <select
                    name="fitnessGoal"
                    value={formData.fitnessGoal}
                    onChange={handleInputChange}
                    className="w-full glass-input px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-snow text-xs sm:text-sm focus:outline-none"
                  >
                    <option value="fat_loss" className="bg-navy">Fat Loss (Caloric Deficit)</option>
                    <option value="muscle_gain" className="bg-navy">Muscle Gain (Caloric Surplus)</option>
                    <option value="recomposition" className="bg-navy">Body Recomposition (Maintain & Tone)</option>
                    <option value="general_health" className="bg-navy">General Health & Fitness</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">Diet Preference</label>
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {[
                      { val: 'veg', label: 'Vegetarian' },
                      { val: 'vegan', label: 'Vegan' },
                      { val: 'eggetarian', label: 'Eggetarian' },
                      { val: 'non-veg', label: 'Non-Vegetarian' }
                    ].map((pref) => (
                      <button
                        key={pref.val}
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, dietPreference: pref.val }))}
                        className={`py-2.5 sm:py-3 px-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
                          formData.dietPreference === pref.val
                            ? 'bg-gold border-gold text-navy shadow-md shadow-gold/10'
                            : 'bg-navy-light/40 border-gold/10 hover:border-gold/30 text-snow-dim'
                        }`}
                      >
                        <Apple className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate">{pref.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Supplements Toggle option */}
                <div className="flex items-center gap-3 bg-navy-light/20 p-3 sm:p-4 rounded-xl border border-gold/10">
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
                <div className="space-y-2.5 sm:space-y-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                    Medical Conditions
                  </label>
                  <div className="flex flex-wrap gap-2 items-center p-3 sm:p-4 bg-navy-light/20 rounded-xl border border-gold/10 min-h-[52px]">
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
                              className="hover:text-snow text-gold-light/60 transition-colors"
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
                      className="flex items-center gap-1 bg-gold/20 hover:bg-gold/30 text-gold py-1 px-2.5 sm:px-3 rounded-full text-xs font-bold transition-colors ml-auto cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {formData.medicalConditions.length === 0 ? 'Add Conditions' : 'Add More'}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-gold/10">
            {step > 1 ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={prevStep}
                className="flex items-center gap-1.5 sm:gap-2 text-snow-dim hover:text-snow font-bold text-xs sm:text-sm"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </motion.button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={nextStep}
                className="bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 px-4 sm:px-5 rounded-lg flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm shadow-lg shadow-gold/10"
              >
                Continue
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 px-5 sm:px-6 rounded-lg flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm shadow-lg shadow-gold/10"
              >
                {loading ? (
                  <div className="h-4 w-4 sm:h-5 sm:w-5 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
                ) : (
                  'Complete Setup'
                )}
              </motion.button>
            )}
          </div>
        </motion.div>
      </div>
    </main>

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

export default Onboarding;
