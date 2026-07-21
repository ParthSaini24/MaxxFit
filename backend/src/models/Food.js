const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, default: 'General' }, // e.g. Grains, Protein, Dairy, Snacks
  foodCategory: {
    type: String,
    enum: ['Main Course', 'Protein', 'Grain', 'Vegetable', 'Fruit', 'Dairy', 'Beverage', 'Snack', 'Dessert', 'Salad'],
    default: 'Main Course'
  },
  mealTypes: {
    type: [{
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner', 'Pre Workout', 'Post Workout', 'Midnight Snack', 'Cheat Meal', 'Brunch']
    }],
    default: ['Lunch', 'Dinner']
  },
  mealPriority: [{
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner', 'Pre Workout', 'Post Workout', 'Midnight Snack', 'Cheat Meal', 'Brunch']
    },
    priority: { type: Number, default: 10, min: 1, max: 10 }
  }],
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
  prepTimeMinutes: { type: Number, default: 15 },
  prepTime: { type: String, default: '' },
  ingredients: { type: [String], default: [] },
  instructions: { type: [String], default: [] },
  servings: { type: Number, default: 1 },
  imageUrl: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Food', foodSchema);
