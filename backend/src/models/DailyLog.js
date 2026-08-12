const mongoose = require('mongoose');

const dailyLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  foods: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'Food' }, // null for custom foods
    name: { type: String, required: true },
    calories: { type: Number, required: true },
    protein: { type: Number, required: true },
    carbs: { type: Number, required: true },
    fat: { type: Number, required: true },
    fiber: { type: Number, required: true, default: 0 },
    quantity: { type: Number, required: true }, // serving multiplier
    imageUrl: { type: String, default: '' },
    servingSize: { type: Number, default: 1 },
    servingUnit: { type: String, default: 'serving' }
  }],
  goals: {
    calories: { type: Number, required: true },
    protein: { type: Number, required: true },
    carbs: { type: Number, required: true },
    fat: { type: Number, required: true },
    fiber: { type: Number, required: true, default: 25 }
  },
  isGoalsOverridden: { type: Boolean, default: false },
  totals: {
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fiber: { type: Number, default: 0 }
  }
}, { timestamps: true });

module.exports = mongoose.model('DailyLog', dailyLogSchema);
