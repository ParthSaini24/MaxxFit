const mongoose = require('mongoose');

const waterLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true // Format YYYY-MM-DD
  },
  amount: {
    type: Number,
    required: true // in ml
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  }
}, {
  timestamps: true
});

// Index user and date for faster querying
waterLogSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('WaterLog', waterLogSchema);
