const express = require('express');
const router = express.Router();
const { 
  getMealPlan, 
  regenerateMealPlan, 
  logMealToCalorieTracker 
} = require('../controllers/mealPlanController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getMealPlan);

router.route('/regenerate')
  .post(protect, regenerateMealPlan);

router.route('/log')
  .post(protect, logMealToCalorieTracker);

module.exports = router;
