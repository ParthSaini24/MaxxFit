const express = require('express');
const router = express.Router();
const {
  getWorkoutLogs,
  createWorkoutLog,
  deleteWorkoutLog
} = require('../controllers/workoutLogController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getWorkoutLogs)
  .post(protect, createWorkoutLog);

router.route('/:id')
  .delete(protect, deleteWorkoutLog);

module.exports = router;
