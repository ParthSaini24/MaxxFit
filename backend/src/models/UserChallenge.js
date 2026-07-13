const mongoose = require('mongoose');

const userChallengeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  challenge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Challenge',
    required: true
  },
  startDate: {
    type: Date,
    default: Date.now,
    required: true
  },
  progress: {
    type: Number,
    default: 0 // days completed
  },
  streak: {
    type: Number,
    default: 0 // current consecutive days streak
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'failed'],
    default: 'active',
    required: true
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('UserChallenge', userChallengeSchema);
