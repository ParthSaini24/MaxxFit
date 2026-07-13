const mongoose = require('mongoose');

const sleepLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true // Format YYYY-MM-DD
  },
  hoursSlept: {
    type: Number,
    required: true // in hours (e.g. 7.5)
  },
  quality: {
    type: Number,
    min: 1,
    max: 5,
    required: false // 1 to 5 scale
  },
  bedtime: {
    type: String,
    required: false // Format HH:MM
  },
  wakeTime: {
    type: String,
    required: false // Format HH:MM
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
sleepLogSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('SleepLog', sleepLogSchema);
