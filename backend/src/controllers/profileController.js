const User = require('../models/User');

const calculateMetrics = (profile) => {
  if (!profile || !profile.weight || !profile.height || !profile.age || !profile.gender) {
    return null;
  }
  const { weight, height, age, gender, activityLevel, fitnessGoal } = profile;
  
  // Mifflin-St Jeor Equation
  let bmr = 10 * weight + 6.25 * height - 5 * age;
  if (gender === 'male') {
    bmr += 5;
  } else if (gender === 'female') {
    bmr -= 161;
  } else {
    bmr -= 78; // neutral modifier for other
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
  const proteinGoal = Math.round(weight * 2.0); // 2g per kg
  const fatGoal = Math.round((calorieTarget * 0.25) / 9); // 25% of energy from fat
  let carbsGoal = Math.round((calorieTarget - (proteinGoal * 4 + fatGoal * 9)) / 4);
  if (carbsGoal < 0) carbsGoal = 0;

  return {
    bmi,
    bmr: Math.round(bmr),
    tdee,
    targets: {
      calories: calorieTarget,
      protein: proteinGoal,
      carbs: carbsGoal,
      fat: fatGoal
    }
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
        profile: user.profile,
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
    const { name, age, gender, height, weight, activityLevel, fitnessGoal, dietPreference, experienceLevel, includeSupplements } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Backend validation safety net
    if (age !== undefined && age !== '') {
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

    // Update profile fields
    if (!user.profile) {
      user.profile = {};
    }
    user.profile.name = name || user.profile.name;
    user.profile.age = Number(age) || user.profile.age;
    user.profile.gender = gender || user.profile.gender;
    user.profile.height = Number(height) || user.profile.height;
    user.profile.weight = Number(weight) || user.profile.weight;
    user.profile.activityLevel = activityLevel || user.profile.activityLevel;
    user.profile.fitnessGoal = fitnessGoal || user.profile.fitnessGoal;
    user.profile.dietPreference = dietPreference || user.profile.dietPreference;
    user.profile.experienceLevel = experienceLevel || user.profile.experienceLevel;

    if (includeSupplements !== undefined) {
      user.profile.includeSupplements = includeSupplements;
    }

    // If all required onboarding fields are filled, mark as onboarded
    if (
      user.profile.name &&
      user.profile.age &&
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
        profile: user.profile,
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
