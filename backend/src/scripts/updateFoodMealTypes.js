const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const Food = require('../models/Food');

// Rule-based classification helper for any food document
function classifyFood(food) {
  const name = (food.name || '').toLowerCase();
  const category = (food.category || '').toLowerCase();
  const ingredients = (food.ingredients || []).map(i => i.toLowerCase());

  // 1. Determine foodCategory
  let foodCategory = 'Main Course';
  if (
    category.includes('grain') || category.includes('bread') || category.includes('millet') ||
    name.includes('roti') || name.includes('rice') || name.includes('chapati') || name.includes('naan') ||
    name.includes('phulka') || name.includes('paratha') || name.includes('poha') || name.includes('upma') ||
    name.includes('oats') || name.includes('bread') || name.includes('toast') || name.includes('noodle') || name.includes('pasta')
  ) {
    foodCategory = 'Grain';
  } else if (
    category.includes('protein') || category.includes('chicken') || category.includes('fish') || category.includes('meat') ||
    category.includes('egg') || category.includes('pulse') || category.includes('lentil') || category.includes('soy') ||
    name.includes('paneer') || name.includes('tofu') || name.includes('egg') || name.includes('chicken') ||
    name.includes('fish') || name.includes('soya') || name.includes('dal') || name.includes('rajma') || name.includes('chole') ||
    name.includes('whey') || name.includes('protein')
  ) {
    foodCategory = 'Protein';
  } else if (
    category.includes('vegetable') || name.includes('sabzi') || name.includes('aloo') || name.includes('gobhi') ||
    name.includes('palak') || name.includes('bhindi') || name.includes('gobi') || name.includes('baingan') ||
    name.includes('capsicum') || name.includes('soup')
  ) {
    foodCategory = 'Vegetable';
  } else if (category.includes('salad') || name.includes('salad') || name.includes('cucumber')) {
    foodCategory = 'Salad';
  } else if (
    category.includes('fruit') || name.includes('apple') || name.includes('banana') || name.includes('orange') ||
    name.includes('berry') || name.includes('pomegranate') || name.includes('fruit') || name.includes('mango')
  ) {
    foodCategory = 'Fruit';
  } else if (
    category.includes('dairy') || name.includes('milk') || name.includes('curd') || name.includes('yogurt') ||
    name.includes('lassi') || name.includes('cheese')
  ) {
    foodCategory = 'Dairy';
  } else if (
    category.includes('beverage') || name.includes('tea') || name.includes('coffee') || name.includes('juice') ||
    name.includes('shake') || name.includes('water')
  ) {
    foodCategory = 'Beverage';
  } else if (
    category.includes('snack') || category.includes('nut') || category.includes('seed') ||
    name.includes('chana') || name.includes('makhana') || name.includes('almond') || name.includes('walnut') ||
    name.includes('sprouts') || name.includes('bhel') || name.includes('biscuit') || name.includes('peanut butter')
  ) {
    foodCategory = 'Snack';
  }

  // 2. Determine mealTypes & mealPriority
  const mealTypes = [];
  const mealPriority = [];

  // Check Breakfast suitability
  const isBreakfastItem = (
    name.includes('oats') || name.includes('poha') || name.includes('upma') || name.includes('idli') ||
    name.includes('dosa') || name.includes('egg') || name.includes('omelette') || name.includes('chilla') ||
    name.includes('paratha') || name.includes('toast') || name.includes('bread') || name.includes('sandwich') ||
    name.includes('muesli') || name.includes('cornflakes') || name.includes('pancake') || name.includes('milk') ||
    name.includes('tea') || name.includes('coffee') || name.includes('smoothie') || name.includes('shake') ||
    name.includes('sprouts') || name.includes('banana') || name.includes('apple') || foodCategory === 'Fruit'
  );

  if (isBreakfastItem) {
    mealTypes.push('Breakfast');
    mealPriority.push({ mealType: 'Breakfast', priority: 10 });
  }

  // Check Lunch suitability
  const isLunchItem = (
    foodCategory === 'Main Course' || foodCategory === 'Grain' || foodCategory === 'Protein' ||
    foodCategory === 'Vegetable' || foodCategory === 'Salad' || foodCategory === 'Dairy' ||
    name.includes('roti') || name.includes('rice') || name.includes('dal') || name.includes('curry') ||
    name.includes('sabzi') || name.includes('paneer') || name.includes('chicken') || name.includes('fish') ||
    name.includes('rajma') || name.includes('chole') || name.includes('biryani') || name.includes('pulao')
  );

  if (isLunchItem) {
    mealTypes.push('Lunch');
    mealPriority.push({ mealType: 'Lunch', priority: isBreakfastItem ? 7 : 10 });
  }

  // Check Dinner suitability
  const isDinnerItem = (
    foodCategory === 'Main Course' || foodCategory === 'Grain' || foodCategory === 'Protein' ||
    foodCategory === 'Vegetable' || foodCategory === 'Salad' || foodCategory === 'Dairy' ||
    name.includes('roti') || name.includes('rice') || name.includes('dal') || name.includes('curry') ||
    name.includes('sabzi') || name.includes('paneer') || name.includes('chicken') || name.includes('fish') ||
    name.includes('khichdi') || name.includes('soup')
  );

  if (isDinnerItem) {
    mealTypes.push('Dinner');
    mealPriority.push({ mealType: 'Dinner', priority: 9 });
  }

  // Check Snacks suitability
  // Hard Exclusion for Snacks: Heavy curries, rice, dal, rotis, biryanis
  const isHeavyMainCourse = [
    'dal', 'chana dal', 'moong dal', 'toor dal', 'masoor dal', 'urad dal', 'dal fry', 'dal tadka',
    'mixed dal', 'rajma', 'chole', 'black chana', 'kabuli chana', 'chana masala', 'chole masala',
    'rajma masala', 'lobia', 'lobiya', 'dal makhani', 'makhani', 'paneer butter', 'butter chicken',
    'chicken curry', 'fish curry', 'egg curry', 'biryani', 'pulao', 'white rice', 'brown rice',
    'cooked rice', 'roti', 'chapati', 'naan', 'phulka', 'korma', 'gravy', 'kadi', 'sambhar'
  ].some(h => name.includes(h));

  const isSnackItem = !isHeavyMainCourse && (
    foodCategory === 'Snack' || foodCategory === 'Fruit' || foodCategory === 'Beverage' ||
    name.includes('roasted chana') || name.includes('sprouted chana') || name.includes('chana chaat') ||
    name.includes('makhana') || name.includes('nuts') || name.includes('almond') ||
    name.includes('walnut') || name.includes('cashew') || name.includes('sprouts') || name.includes('yogurt') ||
    name.includes('curd') || name.includes('shake') || name.includes('protein') || name.includes('tea') ||
    name.includes('coffee') || name.includes('bhel') || name.includes('dhokla') || name.includes('tikka') ||
    name.includes('chilla') || name.includes('smoothie') || name.includes('banana') || name.includes('apple') ||
    name.includes('peanut butter')
  );

  if (isSnackItem) {
    mealTypes.push('Snacks');
    mealPriority.push({ mealType: 'Snacks', priority: isBreakfastItem ? 8 : 10 });
  }

  // Fallback if no mealTypes matched
  if (mealTypes.length === 0) {
    mealTypes.push('Lunch', 'Dinner');
    mealPriority.push({ mealType: 'Lunch', priority: 8 }, { mealType: 'Dinner', priority: 8 });
  }

  // 3. Prep time in minutes
  let prepTimeMinutes = 15;
  if (food.prepTime) {
    const match = food.prepTime.match(/(\d+)/);
    if (match) {
      prepTimeMinutes = parseInt(match[1], 10);
    }
  }

  return {
    foodCategory,
    mealTypes: Array.from(new Set(mealTypes)),
    mealPriority,
    prepTimeMinutes
  };
}

async function runMigration() {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/maxxfit';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB Atlas for Intelligent Meal Categorization Migration...');

    const foods = await Food.find({});
    console.log(`Found ${foods.length} food items to process.`);

    let updatedCount = 0;
    for (const food of foods) {
      const updates = classifyFood(food);
      food.foodCategory = updates.foodCategory;
      food.mealTypes = updates.mealTypes;
      food.mealPriority = updates.mealPriority;
      food.prepTimeMinutes = updates.prepTimeMinutes;

      await food.save();
      updatedCount++;
    }

    console.log(`Successfully migrated ${updatedCount} food items with intelligent categories & meal priorities!`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = { classifyFood };
