const express = require('express');
const router = express.Router();
const { 
  getWorkoutPlan, 
  regenerateWorkoutPlan,
  getAllExercises
} = require('../controllers/workoutPlanController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getWorkoutPlan);

router.route('/regenerate')
  .post(protect, regenerateWorkoutPlan);

router.route('/exercises')
  .get(protect, getAllExercises);

module.exports = router;
