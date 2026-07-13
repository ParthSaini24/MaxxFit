const express = require('express');
const router = express.Router();
const {
  getSleepLogs,
  addSleepLog,
  deleteSleepLog,
  updateSleepGoal
} = require('../controllers/sleepLogController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getSleepLogs)
  .post(protect, addSleepLog);

router.route('/goal')
  .put(protect, updateSleepGoal);

router.route('/:id')
  .delete(protect, deleteSleepLog);

module.exports = router;
