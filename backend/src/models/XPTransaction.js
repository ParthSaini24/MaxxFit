const mongoose = require('mongoose');

const xpTransactionSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['workout', 'calories', 'water', 'sleep', 'streak', 'deduction', 'manual'],
    required: true
  },
  xpChange: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  previousXP: {
    type: Number,
    default: null
  },
  newXP: {
    type: Number,
    default: null
  },
  xpRuleVersion: {
    type: Number,
    default: 1,
    required: true
  }
}, {
  timestamps: true
});

xpTransactionSchema.index({ user: 1, date: 1 });
xpTransactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('XPTransaction', xpTransactionSchema);
