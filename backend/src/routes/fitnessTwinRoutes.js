const express = require('express');
const router = express.Router();
const {
  getLatestSnapshot,
  getSnapshotHistory
} = require('../controllers/fitnessTwinController');
const { protect } = require('../middleware/auth');

router.get('/latest', protect, getLatestSnapshot);
router.get('/history', protect, getSnapshotHistory);

module.exports = router;
