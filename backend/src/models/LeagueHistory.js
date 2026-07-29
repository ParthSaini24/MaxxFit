const mongoose = require('mongoose');

const leagueHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  year: {
    type: Number,
    required: true,
    index: true
  },
  totalXP: {
    type: Number,
    default: 0
  },
  highestXP: {
    type: Number,
    default: 0
  },
  highestLeagueId: {
    type: String,
    default: 'rookie_1',
    required: true
  },
  totalXPEarned: {
    type: Number,
    default: 0
  },
  totalXPLost: {
    type: Number,
    default: 0
  },
  totalRewards: {
    type: Number,
    default: 0
  },
  totalDeductions: {
    type: Number,
    default: 0
  },
  daysActive: {
    type: Number,
    default: 0
  },
  daysMissed: {
    type: Number,
    default: 0
  },
  averageDailyXP: {
    type: Number,
    default: 0
  },
  leaguePromotions: {
    type: Number,
    default: 0
  },
  leagueDemotions: {
    type: Number,
    default: 0
  },
  highestStreak: {
    type: Number,
    default: 0
  },
  longestWorkoutStreak: {
    type: Number,
    default: 0
  },
  xpRuleVersion: {
    type: Number,
    default: 1,
    required: true
  },
  seasonStartedAt: {
    type: Date,
    required: true
  },
  seasonEndedAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

leagueHistorySchema.index({ user: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('LeagueHistory', leagueHistorySchema);
