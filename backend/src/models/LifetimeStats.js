const mongoose = require('mongoose');

const lifetimeStatsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  lifetimeXP: {
    type: Number,
    default: 0
  },
  totalWorkoutsCompleted: {
    type: Number,
    default: 0
  },
  totalCaloriesGoalsCompleted: {
    type: Number,
    default: 0
  },
  totalWaterGoalsCompleted: {
    type: Number,
    default: 0
  },
  totalSleepGoalsCompleted: {
    type: Number,
    default: 0
  },
  totalLeaguePromotions: {
    type: Number,
    default: 0
  },
  totalDaysTracked: {
    type: Number,
    default: 0
  },
  longestEverStreak: {
    type: Number,
    default: 0
  },
  firstLoginDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LifetimeStats', lifetimeStatsSchema);
