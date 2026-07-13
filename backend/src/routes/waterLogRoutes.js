const express = require('express');
const router = express.Router();
const {
  getWaterLogs,
  addWaterLog,
  deleteWaterLog,
  updateWaterGoal
} = require('../controllers/waterLogController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getWaterLogs)
  .post(protect, addWaterLog);

router.route('/goal')
  .put(protect, updateWaterGoal);

router.route('/:id')
  .delete(protect, deleteWaterLog);

module.exports = router;
