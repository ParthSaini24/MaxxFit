const Food = require('../models/Food');
const MealPlan = require('../models/MealPlan');
const DailyLog = require('../models/DailyLog');
const { calculateMetrics } = require('./profileController');
const { MEDICAL_CONDITIONS } = require('../config/medicalConditionsRules');

// Heuristic Daily Meal Plan Generator optimized to balance macros and calories with a protein-first approach
// previousFoodIds: Set of food ID strings from yesterday's plan — used to penalise repeated foods
const generatePlan = (foods, targets, profile = {}, previousFoodIds = new Set()) => {
  const { calories: targetCal, protein: targetProt, carbs: targetCarb, fat: targetFat, fiber: targetFiber = 25 } = targets;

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

    // 1. added sugar / low GI
    if (name.includes('sugar') || name.includes('sweet') || name.includes('jaggery') || name.includes('honey') || name.includes('cola') || name.includes('soda') || name.includes('dessert') || name.includes('chocolate') || name.includes('barfi') || name.includes('halwa')) {
      tags.push('high_added_sugar');
    } else {
      tags.push('low_gi');
    }

    // 2. high fiber
    if (food.fiber >= 5 || (food.carbs > 0 && (food.fiber / food.carbs) > 0.15)) {
      tags.push('high_fiber');
    }

    // 3. sodium
    if (name.includes('pickle') || name.includes('salt') || name.includes('papad') || name.includes('chips') || name.includes('sauce') || name.includes('canned')) {
      tags.push('high_sodium');
    } else {
      tags.push('low_sodium');
    }

    // 4. fat types
    if (name.includes('olive oil') || name.includes('walnut') || name.includes('almond') || name.includes('chia') || name.includes('flax') || name.includes('avocado') || name.includes('mustard oil')) {
      tags.push('healthy_fats');
    }
    if (name.includes('butter') || name.includes('ghee') || name.includes('palm oil') || name.includes('lard') || name.includes('coconut oil') || name.includes('red meat')) {
      tags.push('high_saturated_fat');
    }

    // 5. gluten free
    const glutenGrains = ['wheat', 'barley', 'rye', 'gluten', 'maida', 'suji', 'rawa', 'semolina'];
    const hasGluten = glutenGrains.some(grain => 
      name.includes(grain) || 
      ingredients.some(ing => ing.includes(grain))
    );
    if (!hasGluten) {
      tags.push('gluten_free');
    }

    // 6. purine
    const highPurineFoods = ['spinach', 'mushroom', 'cauliflower', 'shellfish', 'anchovies', 'sardines', 'red meat', 'organ meat', 'yeast', 'lentils', 'rajma', 'chole'];
    const isHighPurine = highPurineFoods.some(p => 
      name.includes(p) || 
      ingredients.some(ing => ing.includes(p))
    );
    if (isHighPurine) {
      tags.push('high_purine');
    }

    return tags;
  };

  const eligibleFoods = foods.filter(f => {
    const name = f.name.toLowerCase();
    const category = f.category.toLowerCase();
    const ingredients = (f.ingredients || []).map(i => i.toLowerCase());
    const tags = getVirtualTags(f);
    
    // Check exclusions (names, categories, ingredients, or tags matching exclusions)
    const isExcluded = allExclusions.some(exc => {
      // Safety net: do not exclude gluten-free / nut-free products when filtering gluten or nuts
      if (exc === 'gluten' && (name.includes('gluten-free') || name.includes('gluten free'))) {
        return false;
      }
      if (exc === 'nut' && (name.includes('nut-free') || name.includes('nut free'))) {
        return false;
      }
      return (
        name.includes(exc) || 
        category.includes(exc) ||
        ingredients.some(ing => ing.includes(exc)) ||
        tags.includes(exc)
      );
    });
    if (isExcluded) return false;

    // Check tags to avoid from medical conditions
    const hasAvoidTag = medicalAvoidTags.some(avoidTag => 
      tags.includes(avoidTag.toLowerCase())
    );
    if (hasAvoidTag) return false;

    return true;
  });

  // Helper to calculate protein density
  const getProteinDensity = (food) => {
    if (!food.calories) return 0;
    return food.protein / food.calories;
  };

  const preferredKeywords = [
    'paneer', 'greek yogurt', 'curd', 'milk', 'egg', 'chicken breast', 'grilled chicken', 'fish',
    'soya chunk', 'soya chunks', 'soya granule', 'soya granules', 'tofu', 'rajma', 'chole', 
    'moong dal', 'mixed dal', 'sprouted moong', 'sprouted chana', 'besan chilla', 
    'moong dal chilla', 'paneer chilla', 'peanut butter', 'roasted chana', 'protein shake', 'whey protein', 'casein protein', 'plant protein'
  ];

  // Helper to score foods based on protein density, preferences, and variety
  const getScore = (food, alreadySelectedNames) => {
    const density = getProteinDensity(food);
    const lowercaseName = food.name.toLowerCase();
    const tags = getVirtualTags(food);
    
    // Check if food matches any preferred protein sources
    const isPreferred = preferredKeywords.some(keyword => lowercaseName.includes(keyword)) ||
                        ['chicken', 'fish', 'eggs', 'supplements', 'soy', 'pulses', 'lentils'].includes(food.category.toLowerCase());
    
    let preferenceBoost = isPreferred ? 3.0 : 1.0;

    // Boost score for foods that contain prioritized medical condition tags (e.g. low-sodium, low-GI)
    medicalPrioritizedTags.forEach(prioTag => {
      if (tags.includes(prioTag.toLowerCase())) {
        preferenceBoost *= 1.5;
      }
    });
    
    // Variety check: penalize duplicates
    const isDuplicate = alreadySelectedNames.has(lowercaseName);
    const duplicatePenalty = isDuplicate ? 0.05 : 1.0;
    
    const dbWeight = food.preferenceWeight !== undefined ? food.preferenceWeight : 3;
    
    // Heavy penalty for foods that appeared in yesterday's plan
    const wasYesterday = previousFoodIds.has(food._id.toString());
    const yesterdayPenalty = wasYesterday ? 0.02 : 1.0;
    
    return (density * 10 + 1) * preferenceBoost * dbWeight * duplicatePenalty * yesterdayPenalty;
  };

  // Selection method prioritizing top-ranked foods (highest score) with variety
  const selectCandidate = (candidates, alreadySelectedNames) => {
    if (!candidates || candidates.length === 0) return null;
    
    const scored = candidates.map(c => ({
      food: c,
      score: getScore(c, alreadySelectedNames)
    }));
    
    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);
    
    // Select from top pool (top 5 or top 33%)
    const poolSize = Math.max(1, Math.min(5, Math.ceil(scored.length * 0.3)));
    const pool = scored.slice(0, poolSize);
    
    const totalScore = pool.reduce((sum, item) => sum + item.score, 0);
    if (totalScore === 0) {
      return pool[0].food;
    }
    
    let rand = Math.random() * totalScore;
    for (const item of pool) {
      if (rand < item.score) {
        return item.food;
      }
      rand -= item.score;
    }
    return pool[pool.length - 1].food;
  };

  // Grouping eligible foods for compiling structured meals
  // Breakfast candidates
  let bfCandidates = eligibleFoods.filter(f => 
    ['eggs', 'supplements'].includes(f.category.toLowerCase()) ||
    f.name.toLowerCase().includes('chilla') ||
    f.name.toLowerCase().includes('oats') ||
    f.name.toLowerCase().includes('yogurt') ||
    f.name.toLowerCase().includes('shake') ||
    f.name.toLowerCase().includes('smoothie')
  );
  if (bfCandidates.length === 0) {
    bfCandidates = eligibleFoods.filter(f => ['breakfast', 'dairy'].includes(f.category.toLowerCase()));
  }
  if (bfCandidates.length === 0) bfCandidates = eligibleFoods;

  // Lunch/Dinner main protein candidates
  let mainProteins = eligibleFoods.filter(f => 
    ['chicken', 'fish', 'meat', 'soy', 'pulses', 'lentils', 'protein'].includes(f.category.toLowerCase()) ||
    f.name.toLowerCase().includes('paneer') ||
    f.name.toLowerCase().includes('tofu') ||
    f.name.toLowerCase().includes('soya')
  );
  if (mainProteins.length === 0) {
    mainProteins = eligibleFoods.filter(f => f.protein > 5);
  }
  if (mainProteins.length === 0) mainProteins = eligibleFoods;

  // Lunch/Dinner carb/grain candidates
  let mainCarbs = eligibleFoods.filter(f => 
    ['grains', 'indian breads', 'millets'].includes(f.category.toLowerCase())
  );
  if (mainCarbs.length === 0) {
    mainCarbs = eligibleFoods.filter(f => f.carbs > f.protein);
  }
  if (mainCarbs.length === 0) mainCarbs = eligibleFoods;

  // Lunch/Dinner veggie/salad candidates
  let veggieGroup = eligibleFoods.filter(f => 
    ['vegetables', 'salads'].includes(f.category.toLowerCase()) ||
    (f.category.toLowerCase() === 'indian dishes' && 
     !f.name.toLowerCase().includes('paneer') && 
     !f.name.toLowerCase().includes('chicken') && 
     !f.name.toLowerCase().includes('mutton') && 
     !f.name.toLowerCase().includes('fish') && 
     !f.name.toLowerCase().includes('dal'))
  );
  if (veggieGroup.length === 0) {
    veggieGroup = eligibleFoods.filter(f => ['vegetables', 'salads', 'indian dishes'].includes(f.category.toLowerCase()));
  }
  if (veggieGroup.length === 0) veggieGroup = eligibleFoods;

  // Snack candidates
  let snackCandidates = eligibleFoods.filter(f => 
    f.name.toLowerCase().includes('chana') ||
    f.name.toLowerCase().includes('sprouts') ||
    f.name.toLowerCase().includes('sprouted') ||
    f.name.toLowerCase().includes('yogurt') ||
    f.name.toLowerCase().includes('curd') ||
    f.name.toLowerCase().includes('paneer') ||
    f.name.toLowerCase().includes('shake') ||
    f.name.toLowerCase().includes('protein') ||
    ['supplements', 'nuts', 'seeds', 'snacks'].includes(f.category.toLowerCase())
  );
  if (snackCandidates.length === 0) {
    snackCandidates = eligibleFoods.filter(f => ['snacks', 'fruits', 'dairy'].includes(f.category.toLowerCase()));
  }
  if (snackCandidates.length === 0) snackCandidates = eligibleFoods;

  // Helper to pick realistic serving multipliers as quantity options
  const getQuantityOptions = (food) => {
    const unit = food.servingUnit;
    const cat = food.category.toLowerCase();
    const name = food.name.toLowerCase();
    
    // Scale portions based on target calories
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
    if (unit === 'scoop') {
      return isHighCal ? [1.5, 2] : [1, 1.5, 2];
    }
    if (unit === 'slice') {
      return [1, 2];
    }
    
    // For foods measured in g/ml, serving size in the database is typically 100g or 100ml.
    // Therefore, the quantity acts as a multiplier of the serving size.
    // A value of 1.0 = 100g, 1.5 = 150g, 2.0 = 200g, 0.5 = 50g.
    if (name.includes('milk') && !name.includes('tea') && !name.includes('coffee')) {
      return isHighCal ? [2.5, 3, 3.5, 4] : [1.5, 2, 2.5, 3];
    }
    if (cat === 'grains' || cat === 'millets') {
      return isHighCal ? [1.5, 2, 2.5, 3] : [1, 1.5, 2];
    }
    if (['pulses', 'lentils', 'chicken', 'fish', 'meat', 'soy', 'protein'].includes(cat) || name.includes('paneer')) {
      return isHighCal ? [1.5, 2, 2.5] : [1, 1.25, 1.5, 2];
    }
    if (['vegetables', 'salads'].includes(cat)) {
      return [0.5, 1, 1.5];
    }
    if (cat === 'dairy' && (name.includes('curd') || name.includes('yogurt'))) {
      return isHighCal ? [1.5, 2, 2.5] : [1, 1.5, 2];
    }
    return isHighCal ? [1, 1.5, 2, 2.5] : [0.5, 1, 1.5, 2];
  };

  const pickRandomQty = (food) => {
    const options = getQuantityOptions(food);
    return options[Math.floor(Math.random() * options.length)];
  };

  let bestPlan = null;
  let minCost = Infinity;

  // Run population-based guided search
  const iterations = 2000;

  for (let i = 0; i < iterations; i++) {
    const breakfast = [];
    const lunch = [];
    const dinner = [];
    const snacks = [];
    const selectedNames = new Set();

    // --- 1. Breakfast ---
    const bfMain = selectCandidate(bfCandidates, selectedNames);
    if (bfMain) {
      const mainQty = pickRandomQty(bfMain);
      breakfast.push({ food: bfMain, quantity: mainQty });
      selectedNames.add(bfMain.name.toLowerCase());

      // Pair breakfast carbs or proteins nicely
      const mainName = bfMain.name.toLowerCase();
      if (mainName.includes('chilla')) {
        // Pair with curd/yogurt if available
        const sideCurd = eligibleFoods.find(f => 
          (f.name.toLowerCase().includes('curd') || f.name.toLowerCase().includes('yogurt')) && 
          !selectedNames.has(f.name.toLowerCase())
        );
        if (sideCurd) {
          breakfast.push({ food: sideCurd, quantity: pickRandomQty(sideCurd) });
          selectedNames.add(sideCurd.name.toLowerCase());
        }
      } else if (mainName.includes('egg') || mainName.includes('omelette')) {
        // Pair eggs with a slice of bread or roti
        const sideToast = mainCarbs.find(f => 
          (f.name.toLowerCase().includes('bread') || f.name.toLowerCase().includes('roti') || f.name.toLowerCase().includes('phulka')) && 
          !selectedNames.has(f.name.toLowerCase())
        );
        if (sideToast) {
          const qty = sideToast.servingUnit === 'g' ? 50 : 1;
          breakfast.push({ food: sideToast, quantity: qty });
          selectedNames.add(sideToast.name.toLowerCase());
        }
      } else if (mainName.includes('yogurt') || mainName.includes('oats')) {
        // Pair yogurt/oats with fruit
        const fruitsList = eligibleFoods.filter(f => f.category.toLowerCase() === 'fruits');
        const sideFruit = selectCandidate(fruitsList, selectedNames);
        if (sideFruit) {
          breakfast.push({ food: sideFruit, quantity: pickRandomQty(sideFruit) });
          selectedNames.add(sideFruit.name.toLowerCase());
        }
      }
    }

    // --- 2. Lunch ---
    const lunchCarb = selectCandidate(mainCarbs, selectedNames);
    const lunchProtein = selectCandidate(mainProteins, selectedNames);
    const lunchVeg = selectCandidate(veggieGroup, selectedNames);

    if (lunchCarb) {
      lunch.push({ food: lunchCarb, quantity: pickRandomQty(lunchCarb) });
      selectedNames.add(lunchCarb.name.toLowerCase());
    }
    if (lunchProtein) {
      lunch.push({ food: lunchProtein, quantity: pickRandomQty(lunchProtein) });
      selectedNames.add(lunchProtein.name.toLowerCase());
    }
    if (lunchVeg) {
      lunch.push({ food: lunchVeg, quantity: pickRandomQty(lunchVeg) });
      selectedNames.add(lunchVeg.name.toLowerCase());
    }

    // --- 3. Dinner ---
    // Try to pick different grain and protein sources for dinner (variety)
    const dinnerCarbCandidates = mainCarbs.filter(c => !selectedNames.has(c.name.toLowerCase()));
    const dinnerCarb = selectCandidate(dinnerCarbCandidates.length > 0 ? dinnerCarbCandidates : mainCarbs, selectedNames);

    const dinnerProtCandidates = mainProteins.filter(p => !selectedNames.has(p.name.toLowerCase()));
    const dinnerProtein = selectCandidate(dinnerProtCandidates.length > 0 ? dinnerProtCandidates : mainProteins, selectedNames);

    const dinnerVegCandidates = veggieGroup.filter(v => !selectedNames.has(v.name.toLowerCase()));
    const dinnerVeg = selectCandidate(dinnerVegCandidates.length > 0 ? dinnerVegCandidates : veggieGroup, selectedNames);

    if (dinnerCarb) {
      dinner.push({ food: dinnerCarb, quantity: pickRandomQty(dinnerCarb) });
      selectedNames.add(dinnerCarb.name.toLowerCase());
    }
    if (dinnerProtein) {
      dinner.push({ food: dinnerProtein, quantity: pickRandomQty(dinnerProtein) });
      selectedNames.add(dinnerProtein.name.toLowerCase());
    }
    if (dinnerVeg) {
      dinner.push({ food: dinnerVeg, quantity: pickRandomQty(dinnerVeg) });
      selectedNames.add(dinnerVeg.name.toLowerCase());
    }

    // --- 4. Snacks ---
    const snack1 = selectCandidate(snackCandidates, selectedNames);
    if (snack1) {
      snacks.push({ food: snack1, quantity: pickRandomQty(snack1) });
      selectedNames.add(snack1.name.toLowerCase());
    }

    // Optional second snack or fruit if needed to reach protein/calorie goals
    if (Math.random() > 0.4) {
      const snack2Candidates = snackCandidates.filter(s => !selectedNames.has(s.name.toLowerCase()));
      const snack2 = selectCandidate(snack2Candidates.length > 0 ? snack2Candidates : snackCandidates, selectedNames);
      if (snack2) {
        snacks.push({ food: snack2, quantity: pickRandomQty(snack2) });
        selectedNames.add(snack2.name.toLowerCase());
      }
    }

    // Calculate candidate totals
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

    // Heuristic Optimization Cost Function
    // 1. Calorie target deviation: limit within ±5%
    const calDiff = cal - targetCal;
    const calPct = Math.abs(calDiff) / targetCal;
    let calCost = 0;
    if (calPct > 0.05) {
      calCost = 1000 + calPct * 100; // Enormous penalty for exceeding calorie target range (±5%)
    } else {
      calCost = calPct * 5;
    }

    // 2. Protein target deviation: must reach or exceed target
    let protCost = 0;
    if (prot < targetProt) {
      protCost = ((targetProt - prot) / targetProt) * 85; // Massive penalty for failing protein target
    } else {
      // Exceeding target is fine and encouraged (muscle gain/maintaining lean muscle)
      const excess = prot - targetProt;
      protCost = -Math.min(12, excess * 0.3); // Reward exceeding up to 40g over target
    }

    // 3. Carb, fat, and fiber deviations (lower weights)
    const diffCarb = Math.abs(carb - targetCarb) / (targetCarb || 1);
    const diffFat = Math.abs(fat - targetFat) / (targetFat || 1);
    const diffFiber = Math.abs(fib - targetFiber) / (targetFiber || 1);

    const cost = calCost + protCost + diffCarb * 1.5 + diffFat * 1.0 + diffFiber * 0.5;

    if (cost < minCost) {
      minCost = cost;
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

    // Add items to DailyLog
    items.forEach(item => {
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
