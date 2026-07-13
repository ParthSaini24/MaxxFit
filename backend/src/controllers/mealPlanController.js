const Food = require('../models/Food');
const MealPlan = require('../models/MealPlan');
const DailyLog = require('../models/DailyLog');
const { calculateMetrics } = require('./profileController');

// Heuristic Daily Meal Plan Generator optimized to balance macros and calories
const generatePlan = (foods, targets) => {
  const { calories: targetCal, protein: targetProt, carbs: targetCarb, fat: targetFat } = targets;

  const getGroup = (categories, names = []) => {
    return foods.filter(f => categories.includes(f.category) || names.includes(f.name));
  };

  const bfMains = getGroup(['Breakfast']);
  const fruitsGroup = getGroup(['Fruits']);
  const dairyGroup = getGroup(['Dairy']);
  const grainsGroup = getGroup(['Grains']);
  const curriesGroup = getGroup(['Lentils', 'Protein', 'Vegetables']);
  const proteinGroup = getGroup(['Protein']);
  const snackGroup = getGroup(['Snacks', 'Fruits']);
  const proteinShakes = foods.filter(f => f.name.toLowerCase().includes('protein') || f.name.toLowerCase().includes('whey'));

  // Helper to pick random item with respect to preference weights
  const pickRandom = (arr) => {
    if (!arr || arr.length === 0) return null;
    
    // Calculate total weight
    let totalWeight = 0;
    for (const item of arr) {
      totalWeight += item.preferenceWeight !== undefined ? item.preferenceWeight : 1;
    }
    
    // Select based on weight distribution
    let randomVal = Math.random() * totalWeight;
    for (const item of arr) {
      const weight = item.preferenceWeight !== undefined ? item.preferenceWeight : 1;
      if (randomVal < weight) {
        return item;
      }
      randomVal -= weight;
    }
    return arr[arr.length - 1];
  };
  
  // Dynamic Quantity Selector based on macro ratio targets
  const pickQty = (food) => {
    const unit = food.servingUnit;
    const category = food.category;
    const isGrain = category === 'Grains' || category === 'Breakfast';
    
    // Check if target is low carb (< 0.12g carb per kcal)
    const isLowCarb = (targetCarb / targetCal) < 0.12;

    if (unit === 'piece' || unit === 'pieces' || unit === 'scoop') {
      if (isGrain && isLowCarb) {
        return pickRandom([1, 2]);
      }
      return pickRandom([1, 2, 3]);
    }
    
    if (isGrain && isLowCarb) {
      return pickRandom([0.5, 1]);
    }
    return pickRandom([0.5, 1, 1.5, 2]);
  };

  // Evaluate targets: high protein target (> 0.06g protein per kcal)
  const isHighProt = (targetProt / targetCal) >= 0.05;

  let bestPlan = null;
  let minCost = Infinity;

  // Run a population-based search (2000 iterations is extremely fast and ensures superb macro matching)
  const iterations = 2000;

  for (let i = 0; i < iterations; i++) {
    const breakfast = [];
    const lunch = [];
    const dinner = [];
    const snacks = [];

    // --- 1. Breakfast Slot ---
    if (bfMains.length > 0) {
      const main = pickRandom(bfMains);
      breakfast.push({ food: main, quantity: pickQty(main) });
    } else if (grainsGroup.length > 0) {
      const main = pickRandom(grainsGroup);
      breakfast.push({ food: main, quantity: pickQty(main) });
    }

    if (Math.random() > 0.4 && fruitsGroup.length > 0) {
      const chosenNames = breakfast.map(item => item.food.name);
      const fruitCandidates = fruitsGroup.filter(f => !chosenNames.includes(f.name));
      if (fruitCandidates.length > 0) {
        const fruit = pickRandom(fruitCandidates);
        breakfast.push({ food: fruit, quantity: pickQty(fruit) });
      }
    }
    if (Math.random() > 0.6 && dairyGroup.length > 0) {
      const chosenNames = breakfast.map(item => item.food.name);
      const dairyCandidates = dairyGroup.filter(d => !chosenNames.includes(d.name));
      if (dairyCandidates.length > 0) {
        const dr = pickRandom(dairyCandidates);
        breakfast.push({ food: dr, quantity: pickQty(dr) });
      }
    }

    // --- 2. Lunch Slot ---
    let lunchGrain;
    if (grainsGroup.length > 0) {
      lunchGrain = pickRandom(grainsGroup);
      lunch.push({ food: lunchGrain, quantity: pickQty(lunchGrain) });
    }

    if (curriesGroup.length > 0) {
      const chosenNames = lunch.map(item => item.food.name);
      const curryCandidates = curriesGroup.filter(c => !chosenNames.includes(c.name));
      const proteinCandidates = proteinGroup.filter(p => !chosenNames.includes(p.name));

      let lunchCurry1;
      const hasProteinFoods = proteinCandidates.length > 0;
      if (isHighProt && hasProteinFoods && Math.random() > 0.2) {
        lunchCurry1 = pickRandom(proteinCandidates);
      } else if (curryCandidates.length > 0) {
        lunchCurry1 = pickRandom(curryCandidates);
      }

      if (lunchCurry1) {
        lunch.push({ food: lunchCurry1, quantity: pickQty(lunchCurry1) });
      }

      if (Math.random() > 0.6 && lunchCurry1) {
        const chosenNamesUpdated = lunch.map(item => item.food.name);
        let curry2Candidates = curriesGroup.filter(c => !chosenNamesUpdated.includes(c.name));
        if (isHighProt && proteinGroup.length > 0 && lunchCurry1.category !== 'Protein') {
          const otherProteins = proteinGroup.filter(c => !chosenNamesUpdated.includes(c.name));
          if (otherProteins.length > 0) {
            curry2Candidates = otherProteins;
          }
        }
        if (curry2Candidates.length > 0) {
          const curry2 = pickRandom(curry2Candidates);
          lunch.push({ food: curry2, quantity: pickQty(curry2) });
        }
      }
    }

    if (Math.random() > 0.4) {
      const chosenNames = lunch.map(item => item.food.name);
      const sides = foods.filter(f => (f.name.includes('Salad') || f.name.includes('Raita') || f.name.includes('Curd')) && !chosenNames.includes(f.name));
      if (sides.length > 0) {
        const side = pickRandom(sides);
        lunch.push({ food: side, quantity: pickQty(side) });
      }
    }

    // --- 3. Dinner Slot ---
    let dinnerGrain;
    const otherGrains = grainsGroup.filter(g => !lunchGrain || g.name !== lunchGrain.name);
    const grainCandidates = otherGrains.length > 0 ? otherGrains : grainsGroup;
    if (grainCandidates.length > 0) {
      dinnerGrain = pickRandom(grainCandidates);
      dinner.push({ food: dinnerGrain, quantity: pickQty(dinnerGrain) });
    }

    if (curriesGroup.length > 0) {
      const lunchCurryNames = lunch.filter(item => item.food.category === 'Lentils' || item.food.category === 'Protein' || item.food.category === 'Vegetables').map(item => item.food.name);
      const dinnerCurryCandidates = curriesGroup.filter(c => !lunchCurryNames.includes(c.name));
      const curryCandidates = dinnerCurryCandidates.length > 0 ? dinnerCurryCandidates : curriesGroup;
      
      const dinnerProteinCandidates = proteinGroup.filter(c => !lunchCurryNames.includes(c.name));
      const proteinCandidates = dinnerProteinCandidates.length > 0 ? dinnerProteinCandidates : proteinGroup;

      const chosenDinnerNames = dinner.map(item => item.food.name);
      const finalCurryCandidates = curryCandidates.filter(c => !chosenDinnerNames.includes(c.name));
      const finalProteinCandidates = proteinCandidates.filter(p => !chosenDinnerNames.includes(p.name));

      let dinnerCurry1;
      const hasProteinFoods = finalProteinCandidates.length > 0;
      if (isHighProt && hasProteinFoods && Math.random() > 0.2) {
        dinnerCurry1 = pickRandom(finalProteinCandidates);
      } else if (finalCurryCandidates.length > 0) {
        dinnerCurry1 = pickRandom(finalCurryCandidates);
      }

      if (dinnerCurry1) {
        dinner.push({ food: dinnerCurry1, quantity: pickQty(dinnerCurry1) });
      }

      if (Math.random() > 0.6 && dinnerCurry1) {
        const chosenDinnerNamesUpdated = dinner.map(item => item.food.name);
        let curry2Candidates = curryCandidates.filter(c => !chosenDinnerNamesUpdated.includes(c.name));
        if (isHighProt && proteinGroup.length > 0 && dinnerCurry1.category !== 'Protein') {
          const otherProteins = proteinCandidates.filter(c => !chosenDinnerNamesUpdated.includes(c.name));
          if (otherProteins.length > 0) {
            curry2Candidates = otherProteins;
          }
        }
        if (curry2Candidates.length > 0) {
          const curry2 = pickRandom(curry2Candidates);
          dinner.push({ food: curry2, quantity: pickQty(curry2) });
        }
      }
    }

    const dinnerChosenNames = dinner.map(item => item.food.name);
    const salad = foods.find(f => f.name.toLowerCase().includes('salad') && !dinnerChosenNames.includes(f.name));
    if (salad && Math.random() > 0.3) {
      dinner.push({ food: salad, quantity: 1 });
    }

    // --- 4. Snacks Slot ---
    if (isHighProt && proteinShakes.length > 0 && Math.random() > 0.2) {
      const shake = pickRandom(proteinShakes);
      snacks.push({ food: shake, quantity: pickQty(shake) });
    }
    if (snackGroup.length > 0) {
      const chosenNames = snacks.map(item => item.food.name);
      const snackCandidates = snackGroup.filter(s => !chosenNames.includes(s.name));
      if (snackCandidates.length > 0) {
        const snk = pickRandom(snackCandidates);
        snacks.push({ food: snk, quantity: pickQty(snk) });
      }
    }
    if (snacks.length === 0 && fruitsGroup.length > 0) {
      const chosenNames = snacks.map(item => item.food.name);
      const fruitCandidates = fruitsGroup.filter(f => !chosenNames.includes(f.name));
      if (fruitCandidates.length > 0) {
        const frt = pickRandom(fruitCandidates);
        snacks.push({ food: frt, quantity: pickQty(frt) });
      }
    }

    // Calculate candidate totals
    let cal = 0, prot = 0, carb = 0, fat = 0;
    const addTotals = (list) => {
      list.forEach(item => {
        cal += item.food.calories * item.quantity;
        prot += item.food.protein * item.quantity;
        carb += item.food.carbs * item.quantity;
        fat += item.food.fat * item.quantity;
      });
    };

    addTotals(breakfast);
    addTotals(lunch);
    addTotals(dinner);
    addTotals(snacks);

    // Compute relative deviations
    const diffCal = Math.abs(cal - targetCal) / (targetCal || 1);
    const diffProt = Math.abs(prot - targetProt) / (targetProt || 1);
    const diffCarb = Math.abs(carb - targetCarb) / (targetCarb || 1);
    const diffFat = Math.abs(fat - targetFat) / (targetFat || 1);

    // Weight calories and protein heavily to prevent carb overflow and match profile requirements
    const cost = diffCal * 4.0 + diffProt * 5.0 + diffCarb * 2.0 + diffFat * 1.5;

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
          fat: Math.round(fat)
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

    let mealPlan = await MealPlan.findOne({ user: req.user.id, date })
      .populate('meals.breakfast.food')
      .populate('meals.lunch.food')
      .populate('meals.dinner.food')
      .populate('meals.snacks.food');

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
      const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65 };

      const generated = generatePlan(foods, targets);

      mealPlan = await MealPlan.create({
        user: req.user.id,
        date,
        meals: generated.meals,
        totals: generated.totals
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
    const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65 };

    const generated = generatePlan(foods, targets);

    let mealPlan = await MealPlan.findOneAndUpdate(
      { user: req.user.id, date },
      { meals: generated.meals, totals: generated.totals },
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
      const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65 };
      dailyLog = new DailyLog({
        user: req.user.id,
        date,
        goals: {
          calories: targets.calories,
          protein: targets.protein,
          carbs: targets.carbs,
          fat: targets.fat
        },
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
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
        quantity: item.quantity
      });
    });

    // Recalculate DailyLog totals
    let calories = 0, protein = 0, carbs = 0, fat = 0;
    dailyLog.foods.forEach((item) => {
      calories += Math.round(item.calories * item.quantity);
      protein += Math.round(item.protein * item.quantity);
      carbs += Math.round(item.carbs * item.quantity);
      fat += Math.round(item.fat * item.quantity);
    });
    dailyLog.totals = { calories, protein, carbs, fat };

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
