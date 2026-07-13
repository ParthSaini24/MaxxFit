const mongoose = require('mongoose');

const workoutExerciseSchema = new mongoose.Schema({
  exercise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exercise',
    required: true
  },
  sets: {
    type: Number,
    required: true
  },
  reps: {
    type: String,
    required: true
  }
});

const dayWorkoutSchema = new mongoose.Schema({
  type: {
    type: String,
    default: 'Rest' // e.g. 'Push', 'Pull', 'Legs', 'Upper Body', 'Lower Body', 'Full Body', 'Rest'
  },
  exercises: [workoutExerciseSchema]
});

const workoutPlanSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true // A user has exactly one active weekly split plan
  },
  weekSplit: {
    monday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    tuesday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    wednesday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    thursday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    friday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    saturday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) },
    sunday: { type: dayWorkoutSchema, default: () => ({ type: 'Rest', exercises: [] }) }
  }
}, { timestamps: true });

module.exports = mongoose.model('WorkoutPlan', workoutPlanSchema);
