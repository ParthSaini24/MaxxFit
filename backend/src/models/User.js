const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { calculateAge } = require('../utils/calculateAge');

const userSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: [true, 'Please add an email'], 
    unique: true, 
    lowercase: true, 
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email']
  },
  password: { 
    type: String,
    minlength: [8, 'Password must be at least 8 characters']
  },
  googleId: {
    type: String,
    sparse: true,
    index: true,
  },
  authProvider: {
    type: String,
    enum: ['local', 'google', 'email'],
    default: 'email',
  },
  linkedAuthProviders: {
    type: [String]
  },
  hasPassword: {
    type: Boolean,
    default: true
  },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String },
  emailVerificationExpires: { type: Date },
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
  isOnboarded: { type: Boolean, default: false },
  sidebarPinned: {
    type: Boolean,
    default: false,
  },
  sidebarWidth: {
    type: Number,
    default: 280,
    min: 80,
    max: 420,
  },
  profile: {
    name: { type: String },
    dateOfBirth: { 
      type: Date,
      validate: {
        validator: function(value) {
          if (!value) return true;
          return new Date(value) <= new Date();
        },
        message: 'Date of birth cannot be in the future'
      }
    },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    height: { type: Number }, // in cm
    weight: { type: Number }, // in kg
    activityLevel: { 
      type: String, 
      enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'] 
    },
    fitnessGoal: { 
      type: String, 
      enum: ['fat_loss', 'muscle_gain', 'recomposition', 'general_health'] 
    },
    dietPreference: { 
      type: String, 
      enum: ['veg', 'vegan', 'eggetarian', 'non-veg'] 
    },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner'
    },
    waterGoal: {
      type: Number,
      default: 3000
    },
    waterGoalOverride: {
      type: Number,
      default: null
    },
    sleepGoal: {
      type: Number,
      default: 8
    },
    sleepGoalOverride: {
      type: Number,
      default: null
    },
    includeSupplements: {
      type: Boolean,
      default: true
    },
    medicalConditions: {
      type: [String],
      default: []
    },
    restDaysCount: {
      type: Number,
      default: 2
    },
    preferredRestDays: {
      type: [String],
      default: ['Saturday', 'Sunday']
    },
    hasSetRestDays: {
      type: Boolean,
      default: false
    }
  },
  // League & XP Foundation System fields
  currentXP: {
    type: Number,
    default: 0
  },
  currentLeagueId: {
    type: String,
    default: 'rookie_1'
  },
  highestLeagueId: {
    type: String,
    default: 'rookie_1'
  },
  highestXP: {
    type: Number,
    default: 0
  },
  lastXPProcessedDate: {
    type: String,
    default: null
  },
  seasonYear: {
    type: Number,
    default: () => new Date().getFullYear()
  },
  seasonStartedAt: {
    type: Date,
    default: () => new Date(new Date().getFullYear(), 0, 1)
  },
  seasonEndsAt: {
    type: Date,
    default: () => new Date(new Date().getFullYear(), 11, 31, 23, 59, 59)
  },
  hasSeenLeagueIntro: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Performance indexes for League & XP Leaderboards
userSchema.index({ currentXP: -1 });
userSchema.index({ currentLeagueId: 1 });


// Encrypt password and keep hasPassword & linkedAuthProviders synchronized
userSchema.pre('save', async function(next) {
  // Sync hasPassword with the presence of password field
  this.hasPassword = !!this.password;

  // Backward-compatible migration for linkedAuthProviders
  if (!this.linkedAuthProviders || this.linkedAuthProviders.length === 0) {
    if (this.authProvider === 'google') {
      this.linkedAuthProviders = ['google'];
    } else {
      this.linkedAuthProviders = ['email'];
    }
  }

  // Ensure linkedAuthProviders elements are clean, unique, and ordered correctly
  this.linkedAuthProviders = [...new Set(this.linkedAuthProviders)];

  if (!this.password || !this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Calculate dynamic water target and check overrides
userSchema.pre('save', async function(next) {
  if (this.profile) {
    const hasOverride = this.profile.waterGoalOverride !== undefined && this.profile.waterGoalOverride !== null;

    // If overridden, use the override value
    if (hasOverride) {
      this.profile.waterGoal = this.profile.waterGoalOverride;
    } else {
      const weight = this.profile.weight;
      const height = this.profile.height;

      if (weight && height) {
        // 1. Base hydration: 35ml per kg of body weight
        let target = weight * 35;

        // 2. Activity Level adjustment
        const activityLevel = this.profile.activityLevel || 'sedentary';
        let activityAdjustment = 0;
        switch (activityLevel) {
          case 'sedentary': activityAdjustment = 0; break;
          case 'lightly_active': activityAdjustment = 250; break;
          case 'moderately_active': activityAdjustment = 500; break;
          case 'very_active': activityAdjustment = 750; break;
          case 'extra_active': activityAdjustment = 1000; break;
        }
        target += activityAdjustment;

        // 3. Training/Experience Level adjustment
        const experienceLevel = this.profile.experienceLevel || 'beginner';
        let experienceAdjustment = 0;
        switch (experienceLevel) {
          case 'beginner': experienceAdjustment = 0; break;
          case 'intermediate': experienceAdjustment = 250; break;
          case 'advanced': experienceAdjustment = 500; break;
        }
        target += experienceAdjustment;

        // 4. BMI adjustment
        const heightM = height / 100;
        const bmi = weight / (heightM * heightM);
        let bmiAdjustment = 0;
        if (bmi < 18.5) {
          bmiAdjustment = -250;
        } else if (bmi >= 25 && bmi < 30) {
          bmiAdjustment = 250;
        } else if (bmi >= 30) {
          bmiAdjustment = 500;
        }
        target += bmiAdjustment;

        // Round to nearest 50ml, ensure at least 1500ml minimum target
        target = Math.max(1500, Math.round(target / 50) * 50);

        // Add supplement adjustment (+500ml) if includeSupplements is true/enabled
        if (this.profile.includeSupplements !== false) {
          target += 500;
        }

        this.profile.waterGoal = target;
      } else {
        // Fallback to 3000 if weight or height are not filled yet
        let target = 3000;
        if (this.profile.includeSupplements !== false) {
          target += 500;
        }
        this.profile.waterGoal = target;
      }
    }
  }
  next();
});

// Calculate dynamic sleep target and check overrides
userSchema.pre('save', async function(next) {
  if (this.profile) {
    const hasOverride = this.profile.sleepGoalOverride !== undefined && this.profile.sleepGoalOverride !== null;

    // If overridden, use the override value
    if (hasOverride) {
      this.profile.sleepGoal = this.profile.sleepGoalOverride;
    } else {
      const age = calculateAge(this.profile.dateOfBirth) || this.profile.age;
      const activityLevel = this.profile.activityLevel || 'sedentary';

      let target = 8.0; // Base: 8 hours

      // 1. Activity Level adjustment
      if (activityLevel === 'very_active' || activityLevel === 'extra_active') {
        target += 0.5; // More recovery needed
      } else if (activityLevel === 'sedentary') {
        target -= 0.5; // Less physical recovery needed
      }

      // 2. Age adjustment
      if (age && age < 18) {
        target += 0.5; // Younger users need more sleep
      } else if (age && age > 60) {
        target -= 0.5; // Older users need slightly less sleep
      }

      // 3. Keep within standard 7-9 hours target recommendations
      target = Math.max(7.0, Math.min(9.0, target));

      this.profile.sleepGoal = target;
    }
  }
  next();
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

// League Metadata dynamic resolvers
const { getLeagueById } = require('../config/leagueConfig');

userSchema.virtual('currentLeague').get(function() {
  const league = getLeagueById(this.currentLeagueId || 'rookie_1');
  return league.name;
});

userSchema.virtual('highestLeague').get(function() {
  const league = getLeagueById(this.highestLeagueId || 'rookie_1');
  return league.name;
});

userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('User', userSchema);
