const mongoose = require('mongoose');

const dailyXpSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  date: {
    type: String,
    required: true // YYYY-MM-DD
  },
  workoutXP: {
    type: Number,
    default: 0
  },
  calorieXP: {
    type: Number,
    default: 0
  },
  waterXP: {
    type: Number,
    default: 0
  },
  sleepXP: {
    type: Number,
    default: 0
  },
  streakXP: {
    type: Number,
    default: 0
  },
  deductionXP: {
    type: Number,
    default: 0
  },
  totalXP: {
    type: Number,
    default: 0
  },
  xpRuleVersion: {
    type: Number,
    default: 1,
    required: true
  },
  processedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Enforce single document per user per date
dailyXpSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyXP', dailyXpSchema);
