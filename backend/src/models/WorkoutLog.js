const mongoose = require('mongoose');

const exerciseLogSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  sets: {
    type: Number,
    required: true
  },
  reps: {
    type: String,
    required: true
  },
  muscleGroup: {
    type: String
  },
  equipment: {
    type: String
  }
});

const workoutLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  workoutType: {
    type: String,
    required: true
  },
  dayOfWeek: {
    type: String,
    required: true
  },
  exercises: [exerciseLogSchema],
  notes: {
    type: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
