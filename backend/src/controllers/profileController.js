const User = require('../models/User');
const { MEDICAL_CONDITIONS } = require('../config/medicalConditionsRules');
const { calculateAge } = require('../utils/calculateAge');

const calculateMetrics = (profile) => {
  if (!profile || !profile.weight || !profile.height || !profile.gender) {
    return null;
  }
  const age = calculateAge(profile.dateOfBirth) ?? profile.age ?? null;
  if (age === null || isNaN(age)) {
    return null;
  }
  const { weight, height, gender, activityLevel, fitnessGoal, experienceLevel, medicalConditions } = profile;
  
  // 1. Calculate Basal Metabolic Rate (BMR)
  let bmr = 0;
  
  if (age >= 16 && age <= 17) {
    // Schofield Equation (Weight and Height) for Adolescents (10-18 years group)
    // Validated specifically for growing adolescents to support developmental and metabolic requirements
    if (gender === 'male') {
      bmr = 16.25 * weight + 1.372 * height + 515.5;
    } else if (gender === 'female') {
      bmr = 8.365 * weight + 4.65 * height + 200.0;
    } else {
      // Neutral modifier/average of male and female coefficients for other
      bmr = 12.308 * weight + 3.011 * height + 357.75;
    }
  } else {
    // Mifflin-St Jeor Equation for Adults (18+)
    bmr = 10 * weight + 6.25 * height - 5 * age;
    if (gender === 'male') {
      bmr += 5;
    } else if (gender === 'female') {
      bmr -= 161;
    } else {
      bmr -= 78; // neutral modifier for other
    }
  }

  // TDEE Activity Multipliers
  let multiplier = 1.2;
  switch (activityLevel) {
    case 'sedentary': multiplier = 1.2; break;
    case 'lightly_active': multiplier = 1.375; break;
    case 'moderately_active': multiplier = 1.55; break;
    case 'very_active': multiplier = 1.725; break;
    case 'extra_active': multiplier = 1.9; break;
  }
  const tdee = Math.round(bmr * multiplier);
  
  // BMI Calculation
  const heightM = height / 100;
  const bmi = Math.round((weight / (heightM * heightM)) * 10) / 10;
  
  // Calorie targets based on fitness goal
  let calorieTarget = tdee;
  if (fitnessGoal === 'fat_loss') {
    calorieTarget = tdee - 500;
  } else if (fitnessGoal === 'muscle_gain') {
    calorieTarget = tdee + 300;
  }

  // Macro distribution calculations
  // 1. Evidence-based Protein Multiplier based on Activity Level & Fitness Goal (capped between 0.8g/kg and 2.0g/kg)
  let proteinMultiplier = 1.0;
  if (activityLevel === 'sedentary') {
    proteinMultiplier = 1.0;
  } else if (activityLevel === 'lightly_active') {
    proteinMultiplier = 1.2;
  } else if (activityLevel === 'moderately_active') {
    proteinMultiplier = 1.4;
  } else if (activityLevel === 'very_active' || activityLevel === 'extra_active') {
    proteinMultiplier = 1.6;
  }

  // Adjust for Goal
  if (fitnessGoal === 'fat_loss') {
    proteinMultiplier += 0.2; // Deficit protection
  } else if (fitnessGoal === 'muscle_gain') {
    proteinMultiplier += 0.3; // Muscle building support
  }

  // Adjust for Training Experience Level (Intermediate: +0.1 g/kg, Advanced: +0.2 g/kg)
  const level = (experienceLevel || 'beginner').toLowerCase();
  if (level === 'intermediate') {
    proteinMultiplier += 0.1;
  } else if (level === 'advanced') {
    proteinMultiplier += 0.2;
  }

  // geriatrics: For older adults (60+), ensure protein multiplier is at least 1.2g/kg to prevent sarcopenia and preserve muscle mass
  if (age >= 60) {
    proteinMultiplier = Math.max(1.2, proteinMultiplier);
  }

  // Apply medical conditions protein adjustments
  let finalProteinMultiplier = proteinMultiplier;
  let requiresSupervision = false;
  const warnings = [];

  const userConditions = medicalConditions || [];
  userConditions.forEach(condKey => {
    if (condKey.startsWith('other:')) {
      const customName = condKey.substring(6);
      warnings.push(`Custom condition "${customName}" is active. Nutrition targets are set to your standard healthy baseline. Consult a physician for specific recommendations.`);
      return;
    }
    const cond = MEDICAL_CONDITIONS[condKey];
    if (cond) {
      if (cond.requiresSupervision) {
        requiresSupervision = true;
        if (cond.warningMessage) {
          warnings.push(cond.warningMessage);
        }
      }
      if (cond.rules && cond.rules.proteinAdjustment) {
        finalProteinMultiplier += cond.rules.proteinAdjustment;
      }
    }
  });

  if (requiresSupervision) {
    finalProteinMultiplier = proteinMultiplier; // reset to safe baseline
  }

  finalProteinMultiplier = Math.max(0.8, Math.min(2.0, finalProteinMultiplier));
  const proteinGoal = Math.round(weight * finalProteinMultiplier);

  // 2. Fat Target (Base Percentage)
  let fatPercent = 0.30; // 30% default for general health / recomposition
  if (fitnessGoal === 'fat_loss' || fitnessGoal === 'muscle_gain') {
    fatPercent = 0.25; // 25% for targeted deficit/surplus goals
  }

  // Apply medical condition fat overrides
  let finalFatPercent = fatPercent;
  if (!requiresSupervision) {
    userConditions.forEach(condKey => {
      const cond = MEDICAL_CONDITIONS[condKey];
      if (cond && cond.rules && cond.rules.fatPercentOverride) {
        finalFatPercent = Math.min(finalFatPercent, cond.rules.fatPercentOverride);
      }
    });
  }
  const baseFatGoal = Math.round((calorieTarget * finalFatPercent) / 9);

  // 3. Carbohydrates (Base by difference)
  const baseCarbsGoal = Math.round((calorieTarget - (proteinGoal * 4 + baseFatGoal * 9)) / 4);

  // 4. Adjust Carbohydrates based on Training Experience Level and Medical Conditions
  let carbMultiplier = 1.0;
  if (level === 'intermediate') {
    carbMultiplier = 1.05;
  } else if (level === 'advanced') {
    carbMultiplier = 1.10;
  }

  if (!requiresSupervision) {
    userConditions.forEach(condKey => {
      const cond = MEDICAL_CONDITIONS[condKey];
      if (cond && cond.rules && cond.rules.carbsAdjustment && cond.rules.carbsAdjustment.type === 'multiply') {
        carbMultiplier = Math.min(carbMultiplier, cond.rules.carbsAdjustment.value);
      }
    });
  }

  let carbsGoal = Math.round(Math.max(0, baseCarbsGoal) * carbMultiplier);

  // Enforce a healthy minimum carb floor (120g) to ensure glucose demands for organs/brain are met
  if (carbsGoal < 120) {
    carbsGoal = 120;
  }

  // 5. Adjust Fats to keep total calories consistent, enforcing a healthy 20% floor
  const fatMin = Math.round((calorieTarget * 0.20) / 9);
  let fatGoal = Math.round((calorieTarget - (proteinGoal * 4 + carbsGoal * 4)) / 9);
  if (fatGoal < fatMin) {
    fatGoal = fatMin;
    // Re-adjust carbs down if fat hits the floor to preserve consistency
    carbsGoal = Math.round((calorieTarget - (proteinGoal * 4 + fatGoal * 9)) / 4);
  }
  if (carbsGoal < 0) carbsGoal = 0;
  if (fatGoal < 0) fatGoal = 0;

  // Fiber calculation: 14g per 1000 calories with gender-specific floors
  let fiberGoal = Math.round((calorieTarget / 1000) * 14);
  if (gender === 'male') {
    fiberGoal = Math.max(38, fiberGoal);
  } else if (gender === 'female') {
    fiberGoal = Math.max(25, fiberGoal);
  } else {
    fiberGoal = Math.max(30, fiberGoal);
  }

  // Apply fiber floor from medical conditions if greater
  if (!requiresSupervision) {
    userConditions.forEach(condKey => {
      const cond = MEDICAL_CONDITIONS[condKey];
      if (cond && cond.rules && cond.rules.fiberFloor) {
        fiberGoal = Math.max(fiberGoal, cond.rules.fiberFloor);
      }
    });
  }

  return {
    bmi,
    bmr: Math.round(bmr),
    tdee,
    targets: {
      calories: calorieTarget,
      protein: proteinGoal,
      carbs: carbsGoal,
      fat: fatGoal,
      fiber: fiberGoal
    },
    requiresSupervision,
    medicalWarnings: warnings
  };
};

const formatProfileResponse = (profile) => {
  if (!profile) return { heightUnit: 'cm', weightUnit: 'kg' };
  const profileObj = profile.toObject ? profile.toObject() : { ...profile };
  const derivedAge = calculateAge(profileObj.dateOfBirth) ?? profileObj.age ?? null;

  // Fallback migration for legacy users with unitSystem
  const legacyUnit = profileObj.unitSystem;
  const heightUnit = profileObj.heightUnit || (legacyUnit === 'imperial' ? 'ft_in' : 'cm');
  const weightUnit = profileObj.weightUnit || (legacyUnit === 'imperial' ? 'lbs' : 'kg');

  return {
    ...profileObj,
    heightUnit,
    weightUnit,
    age: derivedAge
  };
};

// @desc    Get user profile & calculated health metrics
// @route   GET /api/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const metrics = calculateMetrics(user.profile);

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        email: user.email,
        isOnboarded: user.isOnboarded,
        sidebarPinned: user.sidebarPinned || false,
        sidebarWidth: user.sidebarWidth || 280,
        hasPassword: user.hasPassword !== false,
        linkedAuthProviders: user.linkedAuthProviders && user.linkedAuthProviders.length > 0 
          ? user.linkedAuthProviders 
          : (user.authProvider === 'google' ? ['google'] : ['email']),
        profile: formatProfileResponse(user.profile),
        metrics: metrics || {}
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile / Complete onboarding
// @route   PUT /api/profile
// @access  Private
const updateUserProfile = async (req, res, next) => {
  try {
    const { name, dateOfBirth, age, gender, height, weight, activityLevel, fitnessGoal, dietPreference, experienceLevel, includeSupplements, medicalConditions, restDaysCount, preferredRestDays, sidebarPinned, sidebarWidth, heightUnit, weightUnit, unitSystem } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Backend validation safety net
    if (dateOfBirth !== undefined && dateOfBirth !== null && dateOfBirth !== '') {
      const calculatedAge = calculateAge(dateOfBirth);
      if (calculatedAge === null) {
        const parsed = new Date(dateOfBirth);
        if (isNaN(parsed.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid Date of Birth' });
        }
        if (parsed > new Date()) {
          return res.status(400).json({ success: false, error: 'Date of Birth cannot be in the future' });
        }
        return res.status(400).json({ success: false, error: 'Invalid Date of Birth' });
      }
      if (calculatedAge < 16 || calculatedAge > 100) {
        return res.status(400).json({ success: false, error: 'Age must be between 16 and 100' });
      }
    } else if (age !== undefined && age !== '') {
      const numAge = Number(age);
      if (isNaN(numAge) || numAge < 16 || numAge > 100) {
        return res.status(400).json({ success: false, error: 'Age must be between 16 and 100' });
      }
    }

    if (weight !== undefined && weight !== '') {
      const numWeight = Number(weight);
      if (isNaN(numWeight) || numWeight < 20 || numWeight > 300) {
        return res.status(400).json({ success: false, error: 'Weight must be between 20 and 300 kg' });
      }
    }

    if (height !== undefined && height !== '') {
      const numHeight = Number(height);
      if (isNaN(numHeight) || numHeight < 100 || numHeight > 250) {
        return res.status(400).json({ success: false, error: 'Height must be between 100 and 250 cm' });
      }
    }

    if (heightUnit !== undefined && !['cm', 'ft_in'].includes(heightUnit)) {
      return res.status(400).json({ success: false, error: 'Invalid height unit. Must be cm or ft_in' });
    }

    if (weightUnit !== undefined && !['kg', 'lbs'].includes(weightUnit)) {
      return res.status(400).json({ success: false, error: 'Invalid weight unit. Must be kg or lbs' });
    }

    if (restDaysCount !== undefined) {
      const numRestDays = Number(restDaysCount);
      if (isNaN(numRestDays) || numRestDays < 1 || numRestDays > 4) {
        return res.status(400).json({ success: false, error: 'Number of rest days must be between 1 and 4' });
      }
    }

    if (preferredRestDays !== undefined) {
      if (!Array.isArray(preferredRestDays)) {
        return res.status(400).json({ success: false, error: 'Preferred rest days must be an array' });
      }
      const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const hasInvalidDay = preferredRestDays.some(d => !validDays.includes(d));
      if (hasInvalidDay) {
        return res.status(400).json({ success: false, error: 'Invalid rest day selected' });
      }
      const count = restDaysCount !== undefined ? Number(restDaysCount) : (user.profile.restDaysCount || 2);
      if (preferredRestDays.length !== count) {
        return res.status(400).json({ success: false, error: `You must select exactly ${count} preferred rest days` });
      }
      const uniqueDays = new Set(preferredRestDays);
      if (uniqueDays.size !== preferredRestDays.length) {
        return res.status(400).json({ success: false, error: 'Duplicate rest days selected' });
      }
    }

    // Update profile fields
    if (!user.profile) {
      user.profile = {};
    }
    user.profile.name = name || user.profile.name;
    if (dateOfBirth !== undefined && dateOfBirth !== null && dateOfBirth !== '') {
      user.profile.dateOfBirth = new Date(dateOfBirth);
      user.profile.age = undefined;
    } else if (age !== undefined && age !== '' && !user.profile.dateOfBirth) {
      user.profile.age = Number(age) || user.profile.age;
    }
    user.profile.gender = gender || user.profile.gender;
    user.profile.height = Number(height) || user.profile.height;
    user.profile.weight = Number(weight) || user.profile.weight;
    
    if (heightUnit !== undefined && ['cm', 'ft_in'].includes(heightUnit)) {
      user.profile.heightUnit = heightUnit;
    } else if (unitSystem !== undefined && !user.profile.heightUnit) {
      user.profile.heightUnit = unitSystem === 'imperial' ? 'ft_in' : 'cm';
    }

    if (weightUnit !== undefined && ['kg', 'lbs'].includes(weightUnit)) {
      user.profile.weightUnit = weightUnit;
    } else if (unitSystem !== undefined && !user.profile.weightUnit) {
      user.profile.weightUnit = unitSystem === 'imperial' ? 'lbs' : 'kg';
    }

    user.profile.activityLevel = activityLevel || user.profile.activityLevel;
    user.profile.fitnessGoal = fitnessGoal || user.profile.fitnessGoal;
    user.profile.dietPreference = dietPreference || user.profile.dietPreference;
    user.profile.experienceLevel = experienceLevel || user.profile.experienceLevel;

    if (restDaysCount !== undefined) {
      user.profile.restDaysCount = Number(restDaysCount);
    }

    if (preferredRestDays !== undefined) {
      user.profile.preferredRestDays = preferredRestDays;
      user.profile.hasSetRestDays = true;
    }

    if (includeSupplements !== undefined) {
      user.profile.includeSupplements = includeSupplements;
    }

    if (medicalConditions !== undefined) {
      user.profile.medicalConditions = medicalConditions;
    }

    if (sidebarPinned !== undefined) {
      user.sidebarPinned = Boolean(sidebarPinned);
    }

    if (sidebarWidth !== undefined) {
      const numWidth = Number(sidebarWidth);
      if (!isNaN(numWidth) && numWidth >= 80 && numWidth <= 420) {
        user.sidebarWidth = numWidth;
      }
    }

    // If all required onboarding fields are filled, mark as onboarded
    if (
      user.profile.name &&
      (user.profile.dateOfBirth || user.profile.age) &&
      user.profile.gender &&
      user.profile.height &&
      user.profile.weight &&
      user.profile.activityLevel &&
      user.profile.fitnessGoal &&
      user.profile.dietPreference
    ) {
      user.isOnboarded = true;
    }

    await user.save();

    const metrics = calculateMetrics(user.profile);

    // Automatically regenerate workout plan and today's meal plan when profile changes
    if (user.isOnboarded) {
      try {
        const Exercise = require('../models/Exercise');
        const WorkoutPlan = require('../models/WorkoutPlan');
        const { generateSplit } = require('./workoutPlanController');
        const Food = require('../models/Food');
        const MealPlan = require('../models/MealPlan');
        const { generatePlan } = require('./mealPlanController');

        // 1. Regenerate Workout Plan
        const exercises = await Exercise.find({});
        if (exercises.length > 0) {
          const generatedSplit = generateSplit(exercises, user.profile);
          await WorkoutPlan.findOneAndUpdate(
            { user: user._id },
            { weekSplit: generatedSplit },
            { new: true, upsert: true }
          );
          console.log('[Auto-Regen] Workout plan successfully updated.');
        }

        // 2. Regenerate Today's Meal Plan
        const dietPreference = user.profile.dietPreference || 'veg';
        let dietFilter = {};
        if (dietPreference === 'vegan') {
          dietFilter.dietType = 'vegan';
        } else if (dietPreference === 'veg') {
          dietFilter.dietType = { $in: ['vegan', 'veg'] };
        } else if (dietPreference === 'eggetarian') {
          dietFilter.dietType = { $in: ['vegan', 'veg', 'eggetarian'] };
        }

        const includeSupplements = user.profile.includeSupplements !== false;
        const queryFilter = { ...dietFilter, isHealthy: true };
        if (!includeSupplements) {
          queryFilter.isSupplement = { $ne: true };
        }

        const foods = await Food.find(queryFilter);
        if (foods.length > 0) {
          const todayStr = new Date().toISOString().split('T')[0];
          
          // Fetch yesterday's plan to avoid repeating the same foods
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = yesterday.toISOString().split('T')[0];
          const yesterdayPlan = await MealPlan.findOne({ user: user._id, date: yesterdayStr });
          const previousFoodIds = new Set();
          if (yesterdayPlan) {
            const allMeals = [
              ...yesterdayPlan.meals.breakfast,
              ...yesterdayPlan.meals.lunch,
              ...yesterdayPlan.meals.dinner,
              ...yesterdayPlan.meals.snacks,
            ];
            allMeals.forEach(item => {
              if (item.food) previousFoodIds.add(item.food.toString());
            });
          }

          if (metrics && metrics.targets) {
            const generatedMeal = generatePlan(foods, metrics.targets, user.profile, previousFoodIds);
            await MealPlan.findOneAndUpdate(
              { user: user._id, date: todayStr },
              { meals: generatedMeal.meals, totals: generatedMeal.totals, generatedAt: new Date() },
              { new: true, upsert: true }
            );
            console.log('[Auto-Regen] Today\'s meal plan successfully updated.');
          }
        }

        // 3. Update today's Calorie Log goals/targets if DailyLog already exists for today
        const DailyLog = require('../models/DailyLog');
        const todayStr = new Date().toISOString().split('T')[0];
        const todayLog = await DailyLog.findOne({ user: user._id, date: todayStr });
        if (todayLog && metrics && metrics.targets) {
          todayLog.goals = {
            calories: metrics.targets.calories,
            protein: metrics.targets.protein,
            carbs: metrics.targets.carbs,
            fat: metrics.targets.fat,
            fiber: metrics.targets.fiber
          };
          await todayLog.save();
          console.log('[Auto-Regen] Today\'s DailyLog targets updated to new profile values.');
        }
      } catch (autoRegenError) {
        console.error('[Warning] Failed to auto-regenerate plans during profile update:', autoRegenError);
      }
    }

    // Also auto-log starting weight to Progress collection if this is onboarding or weight changed
    const Progress = require('../models/Progress');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingProgress = await Progress.findOne({
      user: user._id,
      date: { $gte: today }
    });

    if (!existingProgress && user.profile.weight) {
      await Progress.create({
        user: user._id,
        weight: user.profile.weight,
        date: new Date()
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        email: user.email,
        isOnboarded: user.isOnboarded,
        sidebarPinned: user.sidebarPinned || false,
        sidebarWidth: user.sidebarWidth || 280,
        hasPassword: user.hasPassword !== false,
        linkedAuthProviders: user.linkedAuthProviders && user.linkedAuthProviders.length > 0 
          ? user.linkedAuthProviders 
          : (user.authProvider === 'google' ? ['google'] : ['email']),
        profile: formatProfileResponse(user.profile),
        metrics: metrics || {}
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  calculateMetrics
};
