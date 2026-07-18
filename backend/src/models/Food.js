const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, default: 'General' }, // e.g. Grains, Protein, Dairy, Snacks
  calories: { type: Number, required: true }, // per serving size
  protein: { type: Number, required: true }, // in grams
  carbs: { type: Number, required: true }, // in grams
  fat: { type: Number, required: true }, // in grams
  fiber: { type: Number, required: true, default: 0 }, // in grams
  servingSize: { type: Number, required: true }, // e.g. 100
  servingUnit: { type: String, required: true, default: 'g' }, // e.g. 'g', 'piece', 'scoop'
  dietType: { type: String, required: true, enum: ['vegan', 'veg', 'eggetarian', 'non-veg'], default: 'veg' },
  isSeed: { type: Boolean, default: false },
  isHealthy: { type: Boolean, default: true },
  isSupplement: { type: Boolean, default: false },
  preferenceWeight: { type: Number, default: 1 },
  prepTime: { type: String, default: '' },
  ingredients: { type: [String], default: [] },
  instructions: { type: [String], default: [] },
  servings: { type: Number, default: 1 }
}, { timestamps: true });

module.exports = mongoose.model('Food', foodSchema);
