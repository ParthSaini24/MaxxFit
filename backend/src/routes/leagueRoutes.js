const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

const {
  getLeagueStatus,
  getLeagueProgress,
  getSeasonInfo,
  getLeagueStats,
  getLeaderboard,
  getTransactions,
  getDailySummaries,
  getLeagueEvents,
  getLeagueHistory,
  manualXPAdjustment,
  triggerDailyXPProcess,
  triggerSeasonReset,
  dismissLeagueIntro
} = require('../controllers/leagueController');

// All routes are protected
router.use(protect);

router.get('/status', getLeagueStatus);
router.get('/progress', getLeagueProgress);
router.get('/season', getSeasonInfo);
router.get('/stats', getLeagueStats);
router.get('/leaderboard', getLeaderboard);
router.get('/transactions', getTransactions);
router.get('/daily-summaries', getDailySummaries);
router.get('/events', getLeagueEvents);
router.get('/history', getLeagueHistory);

router.post('/dismiss-intro', dismissLeagueIntro);

// Manual & dev triggers
router.post('/manual-adjust', manualXPAdjustment);
router.post('/process-daily', triggerDailyXPProcess);
router.post('/reset-season', triggerSeasonReset);

module.exports = router;
