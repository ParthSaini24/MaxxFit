const Food = require('../models/Food');
const MealPlan = require('../models/MealPlan');
const DailyLog = require('../models/DailyLog');
const { calculateMetrics } = require('./profileController');
const { MEDICAL_CONDITIONS } = require('../config/medicalConditionsRules');

const {
  MEAL_COMPOSITION_TEMPLATES,
  HARD_RESTRICTIONS,
  FOOD_PAIRINGS,
  getPairingScore,
  GOAL_WEIGHTS
} = require('../config/mealPlanRules');

// Intelligent Daily Meal Plan Generator
// previousFoodIds: Set of food ID strings from yesterday's plan — used to penalise repeated foods
const generatePlan = (foods, targets, profile = {}, previousFoodIds = new Set()) => {
  const { calories: targetCal, protein: targetProt, carbs: targetCarb, fat: targetFat, fiber: targetFiber = 25 } = targets;
  const userGoal = (profile.goal || 'maintenance').toLowerCase().replace(' ', '_');

  // 1. Respect allergies, excluded foods, and medical condition rules
  const { allergies = [], exclusions = [], excludedFoods = [], medicalConditions = [] } = profile;
  
  const medicalExclusions = [];
  const medicalPrioritizedTags = [];
  const medicalAvoidTags = [];

  medicalConditions.forEach(condKey => {
    const cond = MEDICAL_CONDITIONS[condKey];
    if (cond && cond.rules) {
      if (cond.rules.excludeIngredients) {
        medicalExclusions.push(...cond.rules.excludeIngredients);
      }
      if (cond.rules.tagsToPrioritize) {
        medicalPrioritizedTags.push(...cond.rules.tagsToPrioritize);
      }
      if (cond.rules.tagsToAvoid) {
        medicalAvoidTags.push(...cond.rules.tagsToAvoid);
      }
    }
  });

  const allExclusions = [...allergies, ...exclusions, ...excludedFoods, ...medicalExclusions]
    .map(e => e.toString().toLowerCase().trim())
    .filter(Boolean);

  const getVirtualTags = (food) => {
    const tags = [];
    const name = food.name.toLowerCase();
    const ingredients = (food.ingredients || []).map(i => i.toLowerCase());

    if (name.includes('sugar') || name.includes('sweet') || name.includes('jaggery') || name.includes('honey') || name.includes('cola') || name.includes('soda') || name.includes('dessert') || name.includes('chocolate') || name.includes('barfi') || name.includes('halwa')) {
      tags.push('high_added_sugar');
    } else {
      tags.push('low_gi');
    }

    if (food.fiber >= 5 || (food.carbs > 0 && (food.fiber / food.carbs) > 0.15)) {
      tags.push('high_fiber');
    }

    if (name.includes('pickle') || name.includes('salt') || name.includes('papad') || name.includes('chips') || name.includes('sauce') || name.includes('canned')) {
      tags.push('high_sodium');
    } else {
      tags.push('low_sodium');
    }

    if (name.includes('olive oil') || name.includes('walnut') || name.includes('almond') || name.includes('chia') || name.includes('flax') || name.includes('avocado') || name.includes('mustard oil')) {
      tags.push('healthy_fats');
    }
    if (name.includes('butter') || name.includes('ghee') || name.includes('palm oil') || name.includes('lard') || name.includes('coconut oil') || name.includes('red meat')) {
      tags.push('high_saturated_fat');
    }

    const glutenGrains = ['wheat', 'barley', 'rye', 'gluten', 'maida', 'suji', 'rawa', 'semolina'];
    const hasGluten = glutenGrains.some(grain => 
      name.includes(grain) || ingredients.some(ing => ing.includes(grain))
    );
    if (!hasGluten) tags.push('gluten_free');

    const highPurineFoods = ['spinach', 'mushroom', 'cauliflower', 'shellfish', 'anchovies', 'sardines', 'red meat', 'organ meat', 'yeast', 'lentils', 'rajma', 'chole'];
    const isHighPurine = highPurineFoods.some(p => 
      name.includes(p) || ingredients.some(ing => ing.includes(p))
    );
    if (isHighPurine) tags.push('high_purine');

    return tags;
  };

  const eligibleFoods = foods.filter(f => {
    const name = f.name.toLowerCase();
    const category = f.category.toLowerCase();
    const ingredients = (f.ingredients || []).map(i => i.toLowerCase());
    const tags = getVirtualTags(f);
    
    const isExcluded = allExclusions.some(exc => {
      if (exc === 'gluten' && (name.includes('gluten-free') || name.includes('gluten free'))) return false;
      if (exc === 'nut' && (name.includes('nut-free') || name.includes('nut free'))) return false;
      return (
        name.includes(exc) || category.includes(exc) || ingredients.some(ing => ing.includes(exc)) || tags.includes(exc)
      );
    });
    if (isExcluded) return false;

    const hasAvoidTag = medicalAvoidTags.some(avoidTag => tags.includes(avoidTag.toLowerCase()));
    if (hasAvoidTag) return false;

    return true;
  });

  // Helper to calculate score of a candidate food for a specific meal slot
  const getFoodScore = (food, slotName, alreadySelectedNames) => {
    const nameLower = food.name.toLowerCase();
    
    // 1. Goal-based weight multiplier
    const goalWeightFn = GOAL_WEIGHTS[userGoal] || GOAL_WEIGHTS.maintenance;
    const goalWeight = goalWeightFn(food);

    // 2. Meal Priority multiplier
    const priorityObj = (food.mealPriority || []).find(p => p.mealType === slotName);
    const priorityWeight = priorityObj ? (priorityObj.priority / 10) : 0.8;

    // 3. Database preference weight
    const dbWeight = food.preferenceWeight !== undefined ? food.preferenceWeight : 3;

    // 4. Same-day & Consecutive-day non-repetition penalty
    const isSameDayDuplicate = alreadySelectedNames.has(nameLower);
    const sameDayPenalty = isSameDayDuplicate ? 0.05 : 1.0;

    const wasYesterday = previousFoodIds.has(food._id.toString());
    const yesterdayPenalty = wasYesterday ? 0.02 : 1.0;

    return goalWeight * priorityWeight * dbWeight * sameDayPenalty * yesterdayPenalty;
  };

  // Selection helper prioritizing candidates with top scores
  const selectCandidate = (candidates, slotName, alreadySelectedNames, anchorFood = null) => {
    if (!candidates || candidates.length === 0) return null;

    const scored = candidates.map(c => {
      let score = getFoodScore(c, slotName, alreadySelectedNames);
      if (anchorFood) {
        score *= getPairingScore(anchorFood, c);
      }
      return { food: c, score };
    });

    scored.sort((a, b) => b.score - a.score);

    const poolSize = Math.max(1, Math.min(5, Math.ceil(scored.length * 0.35)));
    const pool = scored.slice(0, poolSize);

    const totalScore = pool.reduce((sum, item) => sum + item.score, 0);
    if (totalScore === 0) return pool[0].food;

    let rand = Math.random() * totalScore;
    for (const item of pool) {
      if (rand < item.score) return item.food;
      rand -= item.score;
    }
    return pool[pool.length - 1].food;
  };

  // Filter candidates per meal slot enforcing HARD_RESTRICTIONS & mealTypes
  const getSlotCandidates = (slotName) => {
    const exclusions = HARD_RESTRICTIONS[slotName] || [];
    return eligibleFoods.filter(f => {
      const nameLower = f.name.toLowerCase();
      // Hard exclusion check
      if (exclusions.some(exc => nameLower.includes(exc))) {
        return false;
      }
      // Meal type check
      return (f.mealTypes || []).includes(slotName);
    });
  };

  const bfPool = getSlotCandidates('Breakfast');
  const lunchPool = getSlotCandidates('Lunch');
  const dinnerPool = getSlotCandidates('Dinner');
  const snackPool = getSlotCandidates('Snacks');

  // Sub-grouping for Lunch / Dinner templates
  const lunchGrains = lunchPool.filter(f => f.foodCategory === 'Grain' || ['grains', 'indian breads', 'millets'].includes(f.category.toLowerCase()));
  const lunchProteins = lunchPool.filter(f => f.foodCategory === 'Protein' || f.foodCategory === 'Main Course' || f.protein > 6);
  const lunchVeggies = lunchPool.filter(f => f.foodCategory === 'Vegetable' || f.foodCategory === 'Salad' || ['vegetables', 'salads'].includes(f.category.toLowerCase()));

  const dinnerProteins = dinnerPool.filter(f => f.foodCategory === 'Protein' || f.foodCategory === 'Main Course' || f.protein > 6);
  const dinnerVeggies = dinnerPool.filter(f => f.foodCategory === 'Vegetable' || f.foodCategory === 'Salad' || ['vegetables', 'salads'].includes(f.category.toLowerCase()));
  const dinnerGrains = dinnerPool.filter(f => f.foodCategory === 'Grain' || ['grains', 'indian breads', 'millets'].includes(f.category.toLowerCase()));

  // Dynamic Portion Scaling Helper
  const getQuantityOptions = (food) => {
    const unit = food.servingUnit;
    const cat = (food.category || '').toLowerCase();
    const name = food.name.toLowerCase();
    
    const isHighCal = targetCal >= 2200;
    const isVeryHighCal = targetCal >= 2600;

    if (unit === 'piece' || unit === 'pieces') {
      if (name.includes('egg')) {
        return isHighCal ? [3, 4, 5] : [2, 3, 4];
      }
      if (name.includes('roti') || name.includes('chapati') || name.includes('phulka') || name.includes('paratha')) {
        return isVeryHighCal ? [3, 4, 5] : (isHighCal ? [2, 3, 4] : [1, 2, 3]);
      }
      return isHighCal ? [2, 3, 4] : [1, 2, 3];
    }
    if (unit === 'scoop') return isHighCal ? [1.5, 2] : [1, 1.5, 2];
    if (unit === 'slice') return [1, 2];

    if (name.includes('milk') && !name.includes('tea') && !name.includes('coffee')) {
      return isHighCal ? [2.5, 3, 3.5] : [1.5, 2, 2.5];
    }
    if (cat === 'grains' || food.foodCategory === 'Grain') {
      return isHighCal ? [1.5, 2, 2.5] : [1, 1.5, 2];
    }
    if (food.foodCategory === 'Protein' || name.includes('paneer')) {
      return isHighCal ? [1.5, 2, 2.5] : [1, 1.25, 1.5];
    }
    if (food.foodCategory === 'Vegetable' || food.foodCategory === 'Salad') {
      return [0.5, 1, 1.5];
    }
    return isHighCal ? [1, 1.5, 2] : [0.5, 1, 1.5];
  };

  const pickRandomQty = (food) => {
    const options = getQuantityOptions(food);
    return options[Math.floor(Math.random() * options.length)];
  };

  let bestPlan = null;
  let bestQualityScore = -Infinity;

  // Run multi-candidate quality evaluation loop
  const iterations = 300;

  for (let i = 0; i < iterations; i++) {
    const breakfast = [];
    const lunch = [];
    const dinner = [];
    const snacks = [];
    const selectedNames = new Set();
    let pairingPoints = 0;

    // --- 1. Breakfast Assembly ---
    const bfMain = selectCandidate(bfPool.length > 0 ? bfPool : eligibleFoods, 'Breakfast', selectedNames);
    if (bfMain) {
      breakfast.push({ food: bfMain, quantity: pickRandomQty(bfMain) });
      selectedNames.add(bfMain.name.toLowerCase());

      // Optional paired side drink / fruit
      const bfSides = bfPool.filter(f => 
        (f.foodCategory === 'Dairy' || f.foodCategory === 'Beverage' || f.foodCategory === 'Fruit') &&
        !selectedNames.has(f.name.toLowerCase())
      );
      if (bfSides.length > 0 && Math.random() > 0.3) {
        const side = selectCandidate(bfSides, 'Breakfast', selectedNames, bfMain);
        if (side) {
          breakfast.push({ food: side, quantity: pickRandomQty(side) });
          selectedNames.add(side.name.toLowerCase());
          pairingPoints += getPairingScore(bfMain, side);
        }
      }
    }

    // --- 2. Lunch Assembly (Grain + Protein + Veggie) ---
    const lGrain = selectCandidate(lunchGrains.length > 0 ? lunchGrains : lunchPool, 'Lunch', selectedNames);
    if (lGrain) {
      lunch.push({ food: lGrain, quantity: pickRandomQty(lGrain) });
      selectedNames.add(lGrain.name.toLowerCase());
    }

    const lProtein = selectCandidate(lunchProteins.length > 0 ? lunchProteins : lunchPool, 'Lunch', selectedNames, lGrain);
    if (lProtein) {
      lunch.push({ food: lProtein, quantity: pickRandomQty(lProtein) });
      selectedNames.add(lProtein.name.toLowerCase());
      if (lGrain) pairingPoints += getPairingScore(lGrain, lProtein);
    }

    const lVeg = selectCandidate(lunchVeggies.length > 0 ? lunchVeggies : lunchPool, 'Lunch', selectedNames, lProtein);
    if (lVeg) {
      lunch.push({ food: lVeg, quantity: pickRandomQty(lVeg) });
      selectedNames.add(lVeg.name.toLowerCase());
    }

    // --- 3. Dinner Assembly (Protein + Veggie + Optional Light Grain) ---
    const dProtCandidates = dinnerProteins.filter(p => !selectedNames.has(p.name.toLowerCase()));
    const dProtein = selectCandidate(dProtCandidates.length > 0 ? dProtCandidates : dinnerProteins, 'Dinner', selectedNames);
    if (dProtein) {
      dinner.push({ food: dProtein, quantity: pickRandomQty(dProtein) });
      selectedNames.add(dProtein.name.toLowerCase());
    }

    const dVegCandidates = dinnerVeggies.filter(v => !selectedNames.has(v.name.toLowerCase()));
    const dVeg = selectCandidate(dVegCandidates.length > 0 ? dVegCandidates : dinnerVeggies, 'Dinner', selectedNames, dProtein);
    if (dVeg) {
      dinner.push({ food: dVeg, quantity: pickRandomQty(dVeg) });
      selectedNames.add(dVeg.name.toLowerCase());
    }

    const dGrainCandidates = dinnerGrains.filter(g => !selectedNames.has(g.name.toLowerCase()));
    const dGrain = selectCandidate(dGrainCandidates.length > 0 ? dGrainCandidates : dinnerGrains, 'Dinner', selectedNames, dProtein);
    if (dGrain) {
      dinner.push({ food: dGrain, quantity: pickRandomQty(dGrain) });
      selectedNames.add(dGrain.name.toLowerCase());
      if (dProtein) pairingPoints += getPairingScore(dProtein, dGrain);
    }

    // --- 4. Snacks Assembly (Strictly Light Healthy Snacks) ---
    const snack1 = selectCandidate(snackPool.length > 0 ? snackPool : eligibleFoods, 'Snacks', selectedNames);
    if (snack1) {
      snacks.push({ food: snack1, quantity: pickRandomQty(snack1) });
      selectedNames.add(snack1.name.toLowerCase());
    }

    if (Math.random() > 0.4) {
      const s2Candidates = snackPool.filter(s => !selectedNames.has(s.name.toLowerCase()));
      const snack2 = selectCandidate(s2Candidates.length > 0 ? s2Candidates : snackPool, 'Snacks', selectedNames, snack1);
      if (snack2) {
        snacks.push({ food: snack2, quantity: pickRandomQty(snack2) });
        selectedNames.add(snack2.name.toLowerCase());
        if (snack1) pairingPoints += getPairingScore(snack1, snack2);
      }
    }

    // Calculate Totals
    let cal = 0, prot = 0, carb = 0, fat = 0, fib = 0;
    const addTotals = (list) => {
      list.forEach(item => {
        cal += item.food.calories * item.quantity;
        prot += item.food.protein * item.quantity;
        carb += item.food.carbs * item.quantity;
        fat += item.food.fat * item.quantity;
        fib += (item.food.fiber || 0) * item.quantity;
      });
    };

    addTotals(breakfast);
    addTotals(lunch);
    addTotals(dinner);
    addTotals(snacks);

    // Multi-Candidate Quality Scoring Function
    const calDiff = Math.abs(cal - targetCal) / targetCal;
    const calPenalty = calDiff > 0.05 ? (calDiff * 1000) : (calDiff * 10);

    const protDiff = prot < targetProt ? ((targetProt - prot) / targetProt) * 100 : -Math.min(10, (prot - targetProt) * 0.2);
    const carbDiff = Math.abs(carb - targetCarb) / (targetCarb || 1);
    const fatDiff = Math.abs(fat - targetFat) / (targetFat || 1);

    const macroCost = calPenalty + protDiff + (carbDiff * 2.0) + (fatDiff * 1.5);
    const totalQualityScore = (pairingPoints * 15) - macroCost;

    if (totalQualityScore > bestQualityScore) {
      bestQualityScore = totalQualityScore;
      bestPlan = {
        meals: {
          breakfast: breakfast.map(i => ({ food: i.food._id, quantity: i.quantity })),
          lunch: lunch.map(i => ({ food: i.food._id, quantity: i.quantity })),
          dinner: dinner.map(i => ({ food: i.food._id, quantity: i.quantity })),
          snacks: snacks.map(i => ({ food: i.food._id, quantity: i.quantity }))
        },
        totals: {
          calories: Math.round(cal),
          protein: Math.round(prot),
          carbs: Math.round(carb),
          fat: Math.round(fat),
          fiber: Math.round(fib)
        }
      };
    }
  }

  return bestPlan;
};

// @desc    Get or auto-generate daily meal plan
// @route   GET /api/meal-plan
// @access  Private
const getMealPlan = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date' });
    }

    // Helper: today's calendar date string in local server time (YYYY-MM-DD)
    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = date === todayStr;

    let mealPlan = await MealPlan.findOne({ user: req.user.id, date })
      .populate('meals.breakfast.food')
      .populate('meals.lunch.food')
      .populate('meals.dinner.food')
      .populate('meals.snacks.food');

    // Auto-refresh: if we already have a plan for today but it was generated
    // on a previous calendar day, delete it so a fresh one is created below.
    if (mealPlan && isToday) {
      const generatedDay = mealPlan.generatedAt
        ? new Date(mealPlan.generatedAt).toISOString().split('T')[0]
        : null;
      if (generatedDay && generatedDay !== todayStr) {
        await MealPlan.deleteOne({ _id: mealPlan._id });
        mealPlan = null;
      }
    }

    if (!mealPlan) {
      const dietPreference = req.user.profile?.dietPreference || 'veg';
      let dietFilter = {};
      if (dietPreference === 'vegan') {
        dietFilter.dietType = 'vegan';
      } else if (dietPreference === 'veg') {
        dietFilter.dietType = { $in: ['vegan', 'veg'] };
      } else if (dietPreference === 'eggetarian') {
        dietFilter.dietType = { $in: ['vegan', 'veg', 'eggetarian'] };
      }

      const includeSupplements = req.user.profile?.includeSupplements !== false;
      const queryFilter = { ...dietFilter, isHealthy: true };
      if (!includeSupplements) {
        queryFilter.isSupplement = { $ne: true };
      }

      const foods = await Food.find(queryFilter);
      if (foods.length === 0) {
        return res.status(404).json({ success: false, error: 'No compatible foods found in database' });
      }

      const metrics = calculateMetrics(req.user.profile) || {};
      const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

      // Fetch yesterday's plan to avoid repeating the same foods
      const yesterday = new Date(date);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      const yesterdayPlan = await MealPlan.findOne({ user: req.user.id, date: yesterdayStr });
      const previousFoodIds = new Set();
      if (yesterdayPlan) {
        const allMeals = [
          ...yesterdayPlan.meals.breakfast,
          ...yesterdayPlan.meals.lunch,
          ...yesterdayPlan.meals.dinner,
          ...yesterdayPlan.meals.snacks,
        ];
        allMeals.forEach(item => {
          if (item.food) previousFoodIds.add(item.food.toString());
        });
      }

      const generated = generatePlan(foods, targets, req.user.profile, previousFoodIds);

      mealPlan = await MealPlan.create({
        user: req.user.id,
        date,
        meals: generated.meals,
        totals: generated.totals,
        generatedAt: new Date()
      });

      // Populate full details for response
      mealPlan = await MealPlan.findById(mealPlan._id)
        .populate('meals.breakfast.food')
        .populate('meals.lunch.food')
        .populate('meals.dinner.food')
        .populate('meals.snacks.food');
    }

    res.status(200).json({ success: true, mealPlan });
  } catch (error) {
    next(error);
  }
};

// @desc    Force regenerate daily meal plan
// @route   POST /api/meal-plan/regenerate
// @access  Private
const regenerateMealPlan = async (req, res, next) => {
  try {
    const { date } = req.body;
    if (!date) {
      return res.status(400).json({ success: false, error: 'Please provide a date' });
    }

    const dietPreference = req.user.profile?.dietPreference || 'veg';
    let dietFilter = {};
    if (dietPreference === 'vegan') {
      dietFilter.dietType = 'vegan';
    } else if (dietPreference === 'veg') {
      dietFilter.dietType = { $in: ['vegan', 'veg'] };
    } else if (dietPreference === 'eggetarian') {
      dietFilter.dietType = { $in: ['vegan', 'veg', 'eggetarian'] };
    }

    const includeSupplements = req.user.profile?.includeSupplements !== false;
    const queryFilter = { ...dietFilter, isHealthy: true };
    if (!includeSupplements) {
      queryFilter.isSupplement = { $ne: true };
    }

    const foods = await Food.find(queryFilter);
    if (foods.length === 0) {
      return res.status(404).json({ success: false, error: 'No compatible foods found in database' });
    }

    const metrics = calculateMetrics(req.user.profile) || {};
    const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

    // Exclude both the currently displayed plan's foods and yesterday's foods to ensure maximum variety
    const previousFoodIds = new Set();

    // 1. Fetch currently displayed plan for this date
    const currentPlan = await MealPlan.findOne({ user: req.user.id, date });
    if (currentPlan) {
      const allCurrentMeals = [
        ...currentPlan.meals.breakfast,
        ...currentPlan.meals.lunch,
        ...currentPlan.meals.dinner,
        ...currentPlan.meals.snacks,
      ];
      allCurrentMeals.forEach(item => {
        if (item.food) previousFoodIds.add(item.food.toString());
      });
    }

    // 2. Fetch yesterday's plan
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const yesterdayPlan = await MealPlan.findOne({ user: req.user.id, date: yesterdayStr });
    if (yesterdayPlan) {
      const allMeals = [
        ...yesterdayPlan.meals.breakfast,
        ...yesterdayPlan.meals.lunch,
        ...yesterdayPlan.meals.dinner,
        ...yesterdayPlan.meals.snacks,
      ];
      allMeals.forEach(item => {
        if (item.food) previousFoodIds.add(item.food.toString());
      });
    }

    const generated = generatePlan(foods, targets, req.user.profile, previousFoodIds);

    let mealPlan = await MealPlan.findOneAndUpdate(
      { user: req.user.id, date },
      { meals: generated.meals, totals: generated.totals, generatedAt: new Date() },
      { new: true, upsert: true }
    );

    mealPlan = await MealPlan.findById(mealPlan._id)
      .populate('meals.breakfast.food')
      .populate('meals.lunch.food')
      .populate('meals.dinner.food')
      .populate('meals.snacks.food');

    res.status(200).json({ success: true, mealPlan });
  } catch (error) {
    next(error);
  }
};

// @desc    Log a meal slot directly to Daily Calorie log
// @route   POST /api/meal-plan/log
// @access  Private
const logMealToCalorieTracker = async (req, res, next) => {
  try {
    const { date, mealType } = req.body;
    if (!date || !mealType) {
      return res.status(400).json({ success: false, error: 'Please provide date and mealType' });
    }

    const mealPlan = await MealPlan.findOne({ user: req.user.id, date })
      .populate('meals.breakfast.food')
      .populate('meals.lunch.food')
      .populate('meals.dinner.food')
      .populate('meals.snacks.food');

    if (!mealPlan) {
      return res.status(404).json({ success: false, error: 'Meal plan not found for this date' });
    }

    const items = mealPlan.meals[mealType];
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, error: `No items to log in ${mealType}` });
    }

    let dailyLog = await DailyLog.findOne({ user: req.user.id, date });
    if (!dailyLog) {
      const metrics = calculateMetrics(req.user.profile) || {};
      const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };
      dailyLog = new DailyLog({
        user: req.user.id,
        date,
        goals: {
          calories: targets.calories,
          protein: targets.protein,
          carbs: targets.carbs,
          fat: targets.fat,
          fiber: targets.fiber
        },
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        foods: []
      });
    }

    // Prevent duplicate logging: filter out items that are already logged in DailyLog for today
    const existingFoodIds = new Set((dailyLog.foods || []).map(f => (f.food?._id || f.food || '').toString()));
    const itemsToLog = items.filter(item => item.food && !existingFoodIds.has(item.food._id.toString()));

    if (itemsToLog.length === 0) {
      return res.status(400).json({ success: false, error: `${mealType.charAt(0).toUpperCase() + mealType.slice(1)} has already been logged to today's tracker!` });
    }

    // Add unlogged items to DailyLog
    itemsToLog.forEach(item => {
      if (!item.food) return;
      dailyLog.foods.push({
        food: item.food._id,
        name: item.food.name,
        calories: item.food.calories,
        protein: item.food.protein,
        carbs: item.food.carbs,
        fat: item.food.fat,
        fiber: item.food.fiber || 0,
        quantity: item.quantity
      });
    });

    // Recalculate DailyLog totals
    let calories = 0, protein = 0, carbs = 0, fat = 0, fiber = 0;
    dailyLog.foods.forEach((item) => {
      calories += Math.round(item.calories * item.quantity);
      protein += Math.round(item.protein * item.quantity);
      carbs += Math.round(item.carbs * item.quantity);
      fat += Math.round(item.fat * item.quantity);
      fiber += Math.round((item.fiber || 0) * item.quantity);
    });
    dailyLog.totals = { calories, protein, carbs, fat, fiber };

    await dailyLog.save();

    res.status(200).json({ 
      success: true, 
      message: `Logged ${mealType} items to Calorie Counter!`, 
      dailyLog 
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMealPlan,
  regenerateMealPlan,
  logMealToCalorieTracker,
  generatePlan
};
