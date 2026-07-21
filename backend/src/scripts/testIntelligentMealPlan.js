const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const Food = require('../models/Food');
const { generatePlan } = require('../controllers/mealPlanController');
const { HARD_RESTRICTIONS } = require('../config/mealPlanRules');

async function testMealGenerator() {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/maxxfit';
    await mongoose.connect(mongoUri);
    console.log('--- Testing Intelligent Meal Planning System ---');

    const foods = await Food.find({});
    console.log(`Loaded ${foods.length} food items from database.`);

    const testProfiles = [
      { name: 'Veg Fat Loss', goal: 'fat_loss', dietType: 'veg', target: { calories: 1600, protein: 110, carbs: 180, fat: 45, fiber: 25 } },
      { name: 'Non-Veg Muscle Gain', goal: 'muscle_gain', dietType: 'non-veg', target: { calories: 2500, protein: 160, carbs: 300, fat: 75, fiber: 30 } },
      { name: 'Vegan Maintenance', goal: 'maintenance', dietType: 'vegan', target: { calories: 2000, protein: 100, carbs: 250, fat: 60, fiber: 28 } }
    ];

    let allTestsPassed = true;

    for (const test of testProfiles) {
      console.log(`\n========================================`);
      console.log(`Testing Profile: ${test.name} (${test.target.calories} kcal)`);
      console.log(`========================================`);

      const filteredFoods = foods.filter(f => {
        if (test.dietType === 'vegan' && f.dietType !== 'vegan') return false;
        if (test.dietType === 'veg' && (f.dietType === 'non-veg' || f.dietType === 'eggetarian')) return false;
        return true;
      });

      const plan = generatePlan(filteredFoods, test.target, { goal: test.goal });

      if (!plan || !plan.meals) {
        console.error(`FAILED: Could not generate plan for ${test.name}`);
        allTestsPassed = false;
        continue;
      }

      console.log(`Totals -> Calories: ${plan.totals.calories} / ${test.target.calories} kcal | Protein: ${plan.totals.protein} / ${test.target.protein}g | Carbs: ${plan.totals.carbs}g | Fat: ${plan.totals.fat}g`);

      // Verify Snacks Hard Exclusions
      const snackFoodIds = plan.meals.snacks.map(s => s.food.toString());
      const snackFoods = foods.filter(f => snackFoodIds.includes(f._id.toString()));
      const snackNames = snackFoods.map(f => f.name);

      console.log(`Snacks items: ${snackNames.join(', ')}`);

      const snackHardExclusions = HARD_RESTRICTIONS.Snacks;
      const invalidSnack = snackNames.find(name => {
        const n = name.toLowerCase();
        return snackHardExclusions.some(h => n.includes(h));
      });

      if (invalidSnack) {
        console.error(`❌ HARD RESTRICTION FAILED: Heavy food "${invalidSnack}" found in Snacks!`);
        allTestsPassed = false;
      } else {
        console.log(`✓ SNACKS VALIDATION PASSED: All snack items are light & realistic.`);
      }

      // Verify Breakfast items
      const bfFoodIds = plan.meals.breakfast.map(b => b.food.toString());
      const bfFoods = foods.filter(f => bfFoodIds.includes(f._id.toString()));
      console.log(`Breakfast items: ${bfFoods.map(f => f.name).join(', ')}`);

      // Verify Lunch items
      const lunchFoodIds = plan.meals.lunch.map(l => l.food.toString());
      const lunchFoods = foods.filter(f => lunchFoodIds.includes(f._id.toString()));
      console.log(`Lunch items: ${lunchFoods.map(f => f.name).join(', ')}`);

      // Verify Dinner items
      const dinnerFoodIds = plan.meals.dinner.map(d => d.food.toString());
      const dinnerFoods = foods.filter(f => dinnerFoodIds.includes(f._id.toString()));
      console.log(`Dinner items: ${dinnerFoods.map(f => f.name).join(', ')}`);
    }

    if (allTestsPassed) {
      console.log(`\n🎉 ALL INTELLIGENT MEAL PLAN TESTS PASSED SUCCESSFULLY!`);
    } else {
      console.error(`\n❌ SOME MEAL PLAN TESTS FAILED. REVIEW LOGS.`);
    }

    await mongoose.disconnect();
    process.exit(allTestsPassed ? 0 : 1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

testMealGenerator();
