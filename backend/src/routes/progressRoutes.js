const express = require('express');
const router = express.Router();
const {
  getProgressLogs,
  createProgressLog,
  updateProgressLog,
  deleteProgressLog
} = require('../controllers/progressController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getProgressLogs)
  .post(protect, createProgressLog);

router.route('/:id')
  .put(protect, updateProgressLog)
  .delete(protect, deleteProgressLog);

module.exports = router;
