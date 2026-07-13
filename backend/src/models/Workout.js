const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscleGroup: { type: String, required: true },
  description: { type: String },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
  defaultSets: { type: Number, default: 3 },
  defaultReps: { type: String, default: '10-12' },
  suitableGoals: [{ type: String, enum: ['fat_loss', 'muscle_gain', 'recomposition', 'general_health'] }]
}, { timestamps: true });

module.exports = mongoose.model('Workout', workoutSchema);
