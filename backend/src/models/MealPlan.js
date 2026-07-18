const mongoose = require('mongoose');

const mealItemSchema = new mongoose.Schema({
  food: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Food', 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    default: 1 // serving multiplier
  }
});

const mealPlanSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  date: { 
    type: String, 
    required: true 
  }, // Format: YYYY-MM-DD
  meals: {
    breakfast: [mealItemSchema],
    lunch: [mealItemSchema],
    dinner: [mealItemSchema],
    snacks: [mealItemSchema]
  },
  totals: {
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fiber: { type: Number, default: 0 }
  },
  // Tracks when this plan was generated so we can auto-refresh stale plans
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Make user and date unique together to prevent duplicate logs per day
mealPlanSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('MealPlan', mealPlanSchema);
