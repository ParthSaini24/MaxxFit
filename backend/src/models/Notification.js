const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['reminder', 'goal_achievement', 'alert', 'streak', 'general'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  read: {
    type: Boolean,
    default: false,
    required: true
  },
  date: {
    type: String,
    required: true // Format YYYY-MM-DD
  },
  uniqueKey: {
    type: String,
    required: true,
    unique: true // Database level duplicate prevention (e.g. "userId-type-date")
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  }
}, {
  timestamps: true
});

// Index user and read status for fast unread count lookups
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
