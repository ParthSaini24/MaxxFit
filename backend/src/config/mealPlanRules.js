/**
 * Intelligent Meal Planning Rules & Templates Configuration
 */

// Composition Templates for structured meal assembly
const MEAL_COMPOSITION_TEMPLATES = {
  Breakfast: {
    primaryCategories: ['Grain', 'Protein', 'Main Course', 'Snack'],
    optionalCategories: ['Fruit', 'Dairy', 'Beverage']
  },
  Lunch: {
    grainCategories: ['Grain'],
    proteinCategories: ['Protein', 'Main Course'],
    vegetableCategories: ['Vegetable', 'Salad']
  },
  Snacks: {
    snackCategories: ['Snack', 'Fruit', 'Dairy', 'Beverage', 'Protein']
  },
  Dinner: {
    proteinCategories: ['Protein', 'Main Course'],
    vegetableCategories: ['Vegetable', 'Salad'],
    optionalGrainCategories: ['Grain']
  }
};

// Hard Exclusions per Meal Slot (Absolute 0 Probability)
const HARD_RESTRICTIONS = {
  Snacks: [
    'dal', 'chana dal', 'moong dal', 'toor dal', 'masoor dal', 'urad dal', 'dal fry', 'dal tadka',
    'mixed dal', 'rajma', 'chole', 'black chana', 'kabuli chana', 'chana masala', 'chole masala',
    'rajma masala', 'lobia', 'lobiya', 'dal makhani', 'makhani', 'paneer butter masala', 'butter chicken',
    'chicken curry', 'fish curry', 'egg curry', 'biryani', 'pulao', 'white rice', 'brown rice',
    'cooked rice', 'roti', 'chapati', 'naan', 'phulka', 'paratha', 'korma', 'gravy',
    'kadi', 'sambhar'
  ],
  Breakfast: [
    'butter chicken', 'chicken curry', 'fish curry', 'biryani', 'pulao', 'dal makhani', 'rajma', 'chole'
  ]
};

// Natural Food Pairings Matrix
const FOOD_PAIRINGS = [
  { trigger: ['roti', 'chapati', 'phulka', 'naan', 'paratha'], pairWith: ['dal', 'paneer', 'chicken', 'egg', 'sabzi', 'rajma', 'chole', 'tofu', 'soya'] },
  { trigger: ['rice', 'pulao', 'biryani'], pairWith: ['dal', 'rajma', 'chole', 'curry', 'kadi', 'fish', 'curd', 'raita', 'paneer'] },
  { trigger: ['oats', 'oatmeal'], pairWith: ['milk', 'yogurt', 'curd', 'banana', 'berries', 'almonds', 'chia', 'protein', 'whey'] },
  { trigger: ['toast', 'bread', 'sandwich'], pairWith: ['peanut butter', 'egg', 'cheese', 'butter', 'avocado', 'jam'] },
  { trigger: ['protein shake', 'whey', 'shake'], pairWith: ['banana', 'oats', 'almonds', 'peanut butter'] },
  { trigger: ['dosa', 'idli', 'uttapam'], pairWith: ['chutney', 'sambar', 'coconut'] },
  { trigger: ['poha', 'upma', 'chilla'], pairWith: ['tea', 'coffee', 'curd', 'green chutney'] }
];

// Helper to calculate compatibility score between two foods
function getPairingScore(foodA, foodB) {
  if (!foodA || !foodB) return 1.0;
  const nameA = foodA.name.toLowerCase();
  const nameB = foodB.name.toLowerCase();

  for (const rule of FOOD_PAIRINGS) {
    const aTriggers = rule.trigger.some(t => nameA.includes(t));
    const bPairs = rule.pairWith.some(p => nameB.includes(p));
    if (aTriggers && bPairs) return 3.0;

    const bTriggers = rule.trigger.some(t => nameB.includes(t));
    const aPairs = rule.pairWith.some(p => nameA.includes(p));
    if (bTriggers && aPairs) return 3.0;
  }

  return 1.0;
}

// Goal-Based Weight Multipliers
const GOAL_WEIGHTS = {
  fat_loss: (food) => {
    // Favor high protein density, high fiber, lower calories
    const proteinDensity = food.calories ? (food.protein / food.calories) : 0;
    const fiberBonus = (food.fiber || 0) > 3 ? 1.3 : 1.0;
    const calPenalty = food.calories > 350 ? 0.7 : 1.0;
    return (proteinDensity * 12 + 1) * fiberBonus * calPenalty;
  },
  muscle_gain: (food) => {
    // Favor high protein and energy/carb density
    const protein = food.protein || 0;
    const carbs = food.carbs || 0;
    return (protein * 1.5 + carbs * 0.8 + 1) * (food.calories > 150 ? 1.2 : 1.0);
  },
  maintenance: (food) => {
    const proteinDensity = food.calories ? (food.protein / food.calories) : 0;
    return proteinDensity * 8 + 1;
  }
};

module.exports = {
  MEAL_COMPOSITION_TEMPLATES,
  HARD_RESTRICTIONS,
  FOOD_PAIRINGS,
  getPairingScore,
  GOAL_WEIGHTS
};
