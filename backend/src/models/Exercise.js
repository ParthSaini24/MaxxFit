const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  muscleGroup: { 
    type: String, 
    required: true,
    enum: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio']
  },
  equipment: { 
    type: String, 
    required: true 
  }, // e.g. Barbell, Dumbbell, Machine, Bodyweight, Cable
  setsGuidance: { 
    type: Number, 
    default: 3 
  },
  repsGuidance: { 
    type: String, 
    default: '10-12' 
  },
  difficulty: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced']
  },
  difficultyLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    required: true
  },
  isSeed: { 
    type: Boolean, 
    default: false 
  },
  needsManualReview: {
    type: Boolean,
    default: false
  },
  animationType: {
    type: String,
    default: ''
  },
  gifUrl: {
    type: String,
    default: ''
  },
  formCues: {
    type: [String],
    default: []
  }
}, { timestamps: true });

module.exports = mongoose.model('Exercise', exerciseSchema);
