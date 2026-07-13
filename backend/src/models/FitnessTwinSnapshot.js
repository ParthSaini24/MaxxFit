const mongoose = require('mongoose');

const fitnessTwinSnapshotSchema = new mongoose.Schema({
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
  projectedGoalDate: {
    type: String, // Can be YYYY-MM-DD or "Not enough data yet" or "Trajectory not aligned with goal"
    required: true
  },
  plateau: {
    type: Boolean,
    default: false
  },
  healthScore: {
    type: Number,
    required: true
  },
  geminiNarrative: {
    type: String
  },
  metrics: {
    calorieAdherence: { type: Number, default: 0 },
    workoutAdherence: { type: Number, default: 0 },
    waterAdherence: { type: Number, default: 0 },
    sleepAdherence: { type: Number, default: 0 },
    weightChangeRate: { type: Number, default: 0 } // kg per week
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FitnessTwinSnapshot', fitnessTwinSnapshotSchema);
