const mongoose = require('mongoose');

const challengeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['calories', 'water', 'sleep', 'workout'],
    required: true
  },
  targetValue: {
    type: Number,
    required: true
  },
  duration: {
    type: Number,
    required: true // in days
  },
  isTemplate: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Challenge', challengeSchema);
