const express = require('express');
const router = express.Router();
const {
  searchFoods,
  createCustomFood,
  getDailyLog,
  addFoodToLog,
  updateLogItem,
  deleteLogItem,
  updateDailyGoals
} = require('../controllers/calorieController');
const { protect } = require('../middleware/auth');

// Food search & custom library routes
router.get('/foods/search', protect, searchFoods);
router.post('/foods/custom', protect, createCustomFood);

// Calorie log routes
router.route('/calorie/log')
  .get(protect, getDailyLog)
  .post(protect, addFoodToLog);

router.route('/calorie/log/goals')
  .put(protect, updateDailyGoals);

router.route('/calorie/log/item/:itemId')
  .put(protect, updateLogItem)
  .delete(protect, deleteLogItem);

module.exports = router;
