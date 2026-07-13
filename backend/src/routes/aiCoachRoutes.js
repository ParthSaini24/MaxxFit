const express = require('express');
const router = express.Router();
const {
  getInsights,
  getChatHistory,
  chatWithCoach,
  clearChatHistory,
  analyzeImage,
  markMessageAsLogged
} = require('../controllers/aiCoachController');
const { protect } = require('../middleware/auth');

router.route('/insights')
  .get(protect, getInsights);

router.route('/chat')
  .get(protect, getChatHistory)
  .post(protect, chatWithCoach)
  .delete(protect, clearChatHistory);

router.route('/analyze-image')
  .post(protect, analyzeImage);

router.route('/chat/item/:messageId/logged')
  .put(protect, markMessageAsLogged);

module.exports = router;
