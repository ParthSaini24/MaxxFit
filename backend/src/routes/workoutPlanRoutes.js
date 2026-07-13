const express = require('express');
const router = express.Router();
const { 
  getWorkoutPlan, 
  regenerateWorkoutPlan 
} = require('../controllers/workoutPlanController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getWorkoutPlan);

router.route('/regenerate')
  .post(protect, regenerateWorkoutPlan);

module.exports = router;
