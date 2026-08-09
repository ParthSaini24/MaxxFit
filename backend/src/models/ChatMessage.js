const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: false
  },
  role: {
    type: String,
    enum: ['user', 'model'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  mediaData: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  },
  imageAnalysis: {
    type: {
      isFood: { type: Boolean, default: true },
      foodName: { type: String },
      servingSize: { type: String },
      calories: { type: Number },
      protein: { type: Number },
      carbs: { type: Number },
      fat: { type: Number },
      fiber: { type: Number, default: 0 },
      confidence: { type: Number },
      message: { type: String },
      isLogged: { type: Boolean, default: false }
    },
    default: undefined
  },
  cheatMealAnalysis: {
    type: {
      mealName:              { type: String },
      estimatedCalories:     { type: Number },
      estimatedProtein:      { type: Number },
      estimatedCarbs:        { type: Number },
      estimatedFat:          { type: Number },
      estimatedFiber:        { type: Number, default: 0 },
      caloriesConsumedToday: { type: Number },
      calorieGoal:           { type: Number },
      caloriesRemaining:     { type: Number },
      macroStatus:           { type: String },
      suggestions: [{
        icon: { type: String },
        text: { type: String }
      }],
      motivationalNote: { type: String },
      isLogged: { type: Boolean, default: false }
    },
    default: undefined
  }
}, {
  timestamps: true
});

// Index chat messages by user and timestamp for quick retrieval of dialogue history
chatMessageSchema.index({ user: 1, timestamp: 1 });
chatMessageSchema.index({ conversation: 1, timestamp: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
