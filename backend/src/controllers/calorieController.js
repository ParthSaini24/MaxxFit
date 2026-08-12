const Food = require('../models/Food');
const DailyLog = require('../models/DailyLog');
const { calculateMetrics } = require('./profileController');
const { MEDICAL_CONDITIONS } = require('../config/medicalConditionsRules');

// Helper: check if a food is not good for the user's medical conditions
const checkMedicalContraindication = (foodName, profile) => {
  const lowercaseName = foodName.toLowerCase();
  const conditions = profile?.medicalConditions || [];
  const warnings = [];

  conditions.forEach(condKey => {
    if (condKey.startsWith('other:')) {
      return;
    }

    const cond = MEDICAL_CONDITIONS[condKey];
    if (!cond) return;

    // 1. Check general ingredient exclusions (celiac, allergies, gout, etc)
    if (cond.rules && cond.rules.excludeIngredients) {
      const matched = cond.rules.excludeIngredients.filter(ing => {
        const ingLower = ing.toLowerCase();
        if (lowercaseName.includes(`${ingLower}-free`) || lowercaseName.includes(`${ingLower} free`)) {
          return false;
        }
        return lowercaseName.includes(ingLower);
      });
      if (matched.length > 0) {
        warnings.push(`Contains potential allergen/exclusion: "${matched[0]}" (avoid for ${cond.label})`);
      }
    }

    // 2. Specialized warning checks
    if (condKey === 'type_2_diabetes' || condKey === 'prediabetes') {
      const highGiKeywords = ['sugar', 'syrup', 'soda', 'cola', 'candy', 'sweet', 'cake', 'donut', 'cookie', 'juice', 'white bread', 'honey'];
      const matched = highGiKeywords.filter(kw => lowercaseName.includes(kw));
      if (matched.length > 0) {
        warnings.push(`High glycemic index food (caution advised for ${cond.label})`);
      }
    }

    if (condKey === 'hypertension') {
      const highSodiumKeywords = ['salted', 'salted pickle', 'pickle', 'chips', 'sauce', 'canned soup', 'soy sauce', 'processed meat', 'salami', 'pepperoni', 'ham', 'bacon'];
      const matched = highSodiumKeywords.filter(kw => lowercaseName.includes(kw));
      if (matched.length > 0) {
        warnings.push(`Potential high sodium food (caution advised for Hypertension)`);
      }
    }

    if (condKey === 'high_cholesterol') {
      const highCholesterolKeywords = ['butter', 'bacon', 'lard', 'margarine', 'french fries', 'heavy cream', 'deep fried', 'egg yolk', 'mayonnaise'];
      const matched = highCholesterolKeywords.filter(kw => lowercaseName.includes(kw));
      if (matched.length > 0) {
        warnings.push(`High saturated fat / cholesterol food (caution advised for High Cholesterol)`);
      }
    }

    if (condKey === 'lactose_intolerance') {
      const dairyKeywords = ['milk', 'cheese', 'heavy cream', 'butter', 'yogurt', 'paneer', 'ice cream'];
      const matched = dairyKeywords.filter(kw => lowercaseName.includes(kw));
      if (matched.length > 0) {
        warnings.push(`Contains dairy/lactose (avoid for Lactose Intolerance)`);
      }
    }

    if (condKey === 'ibs') {
      const highFodmapKeywords = ['garlic', 'onion', 'cabbage', 'cauliflower', 'apple', 'pear', 'milk', 'wheat roti', 'roti'];
      const matched = highFodmapKeywords.filter(kw => lowercaseName.includes(kw));
      if (matched.length > 0) {
        warnings.push(`High FODMAP food (caution advised for IBS)`);
      }
    }
  });

  return warnings;
};

// @desc    Search foods in database
// @route   GET /api/foods/search
// @access  Private
const searchFoods = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(200).json({ success: true, foods: [] });
    }

    // Escape special regex characters to prevent MongoServerError on invalid pattern
    const escapedQuery = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const foods = await Food.find({
      name: { $regex: escapedQuery, $options: 'i' }
    }).limit(15);

    res.status(200).json({ success: true, foods });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a custom food item in database
// @route   POST /api/foods/custom
// @access  Private
const createCustomFood = async (req, res, next) => {
  try {
    const { name, category, calories, protein, carbs, fat, fiber, servingSize, servingUnit } = req.body;

    if (!name || !calories) {
      return res.status(400).json({ success: false, error: 'Please provide food name and calories' });
    }

    const food = await Food.create({
      name,
      category: category || 'Custom',
      calories: Number(calories),
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      fiber: Number(fiber) || 0,
      servingSize: Number(servingSize) || 100,
      servingUnit: servingUnit || 'g',
      isSeed: false
    });

    res.status(201).json({ success: true, food });
  } catch (error) {
    next(error);
  }
};

// Helper: Recalculate totals for a log
const recalculateTotals = (log) => {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;

  log.foods.forEach((item) => {
    calories += Math.round(item.calories * item.quantity);
    protein += Math.round(item.protein * item.quantity);
    carbs += Math.round(item.carbs * item.quantity);
    fat += Math.round(item.fat * item.quantity);
    fiber += Math.round((item.fiber || 0) * item.quantity);
  });

  log.totals = { calories, protein, carbs, fat, fiber };
};

// @desc    Get or initialize daily calorie log
// @route   GET /api/calorie/log
// @access  Private
const getDailyLog = async (req, res, next) => {
  try {
    const { date } = req.query; // Expects YYYY-MM-DD
    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date' });
    }

    let log = await DailyLog.findOne({ user: req.user.id, date }).populate('foods.food');

    // Calculate current live targets matching Dashboard, Profile, and Meal Plan
    const metrics = calculateMetrics(req.user.profile) || {};
    const currentTargets = req.user.metrics?.targets || metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

    if (!log) {
      log = await DailyLog.create({
        user: req.user.id,
        date,
        goals: {
          calories: currentTargets.calories,
          protein: currentTargets.protein,
          carbs: currentTargets.carbs,
          fat: currentTargets.fat,
          fiber: currentTargets.fiber
        },
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        foods: []
      });
    } else if (!log.isGoalsOverridden) {
      log.goals = {
        calories: currentTargets.calories,
        protein: currentTargets.protein,
        carbs: currentTargets.carbs,
        fat: currentTargets.fat,
        fiber: currentTargets.fiber
      };
      await log.save();
    }

    res.status(200).json({ success: true, log });
  } catch (error) {
    next(error);
  }
};

// @desc    Add food item to daily log
// @route   POST /api/calorie/log
// @access  Private
const addFoodToLog = async (req, res, next) => {
  try {
    const { date, foodId, quantity, customFood } = req.body;

    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date' });
    }

    let log = await DailyLog.findOne({ user: req.user.id, date });
    const metrics = calculateMetrics(req.user.profile) || {};
    const currentTargets = req.user.metrics?.targets || metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

    if (!log) {
      log = new DailyLog({
        user: req.user.id,
        date,
        goals: {
          calories: currentTargets.calories,
          protein: currentTargets.protein,
          carbs: currentTargets.carbs,
          fat: currentTargets.fat,
          fiber: currentTargets.fiber
        },
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        foods: []
      });
    }

    let foodItem = {};

    if (foodId) {
      const food = await Food.findById(foodId);
      if (!food) {
        return res.status(404).json({ success: false, error: 'Food item not found' });
      }
      foodItem = {
        food: food._id,
        name: food.name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        fiber: food.fiber || 0,
        quantity: Number(quantity) > 0 ? Number(quantity) : 1,
        imageUrl: food.imageUrl || '',
        servingSize: food.servingSize || 100,
        servingUnit: food.servingUnit || 'g'
      };
    } else if (customFood) {
      // Log manual food details directly
      foodItem = {
        name: customFood.name,
        calories: Number(customFood.calories),
        protein: Number(customFood.protein) || 0,
        carbs: Number(customFood.carbs) || 0,
        fat: Number(customFood.fat) || 0,
        fiber: Number(customFood.fiber) || 0,
        quantity: Number(quantity) > 0 ? Number(quantity) : 1,
        imageUrl: customFood.imageUrl || '',
        servingSize: Number(customFood.servingSize) > 0 ? Number(customFood.servingSize) : 1,
        servingUnit: customFood.servingUnit || 'serving'
      };
    } else {
      return res.status(400).json({ success: false, error: 'Please provide a foodId or custom food details' });
    }

    log.foods.push(foodItem);
    recalculateTotals(log);
    await log.save();

    const warnings = checkMedicalContraindication(foodItem.name, req.user.profile);

    // Populate food reference if it was selected
    const updatedLog = await DailyLog.findById(log._id).populate('foods.food');

    res.status(200).json({ success: true, log: updatedLog, warnings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update food item quantity in log
// @route   PUT /api/calorie/log/item/:itemId
// @access  Private
const updateLogItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { date, quantity } = req.body;

    if (!date || quantity === undefined || quantity === null || isNaN(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({ success: false, error: 'Please provide valid date and positive quantity' });
    }

    const log = await DailyLog.findOne({ user: req.user.id, date });
    if (!log) {
      return res.status(404).json({ success: false, error: 'Daily log not found' });
    }

    const item = log.foods.id(itemId);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Logged item not found' });
    }

    item.quantity = Number(quantity);
    recalculateTotals(log);
    await log.save();

    const updatedLog = await DailyLog.findById(log._id).populate('foods.food');

    res.status(200).json({ success: true, log: updatedLog });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete food item from log
// @route   DELETE /api/calorie/log/item/:itemId
// @access  Private
const deleteLogItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date query' });
    }

    const log = await DailyLog.findOne({ user: req.user.id, date });
    if (!log) {
      return res.status(404).json({ success: false, error: 'Daily log not found' });
    }

    log.foods.pull({ _id: itemId });
    recalculateTotals(log);
    await log.save();

    const updatedLog = await DailyLog.findById(log._id).populate('foods.food');

    res.status(200).json({ success: true, log: updatedLog });
  } catch (error) {
    next(error);
  }
};

// @desc    Update daily goals
// @route   PUT /api/calorie/log/goals
// @access  Private
const updateDailyGoals = async (req, res, next) => {
  try {
    const { date, calories, protein, carbs, fat, fiber } = req.body;

    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date' });
    }

    let log = await DailyLog.findOne({ user: req.user.id, date });
    if (!log) {
      return res.status(404).json({ success: false, error: 'Daily log not found to update goals' });
    }

    log.goals = {
      calories: Number(calories) || log.goals.calories,
      protein: Number(protein) || log.goals.protein,
      carbs: Number(carbs) || log.goals.carbs,
      fat: Number(fat) || log.goals.fat,
      fiber: Number(fiber) || log.goals.fiber
    };
    log.isGoalsOverridden = true;

    await log.save();

    const updatedLog = await DailyLog.findById(log._id).populate('foods.food');

    res.status(200).json({ success: true, log: updatedLog });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchFoods,
  createCustomFood,
  getDailyLog,
  addFoodToLog,
  updateLogItem,
  deleteLogItem,
  updateDailyGoals
};
