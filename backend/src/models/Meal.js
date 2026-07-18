const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack'], required: true },
  dietPreference: { type: String, enum: ['veg', 'vegan', 'eggetarian', 'non-veg'], required: true },
  fitnessGoal: { type: String, enum: ['fat_loss', 'muscle_gain', 'recomposition', 'general_health'], required: true },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
    quantity: { type: Number, default: 1 } // serving multiplier
  }],
  calories: { type: Number, required: true },
  protein: { type: Number, required: true },
  carbs: { type: Number, required: true },
  fat: { type: Number, required: true },
  fiber: { type: Number, required: true, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Meal', mealSchema);
