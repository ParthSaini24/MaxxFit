const express = require('express');
const router = express.Router();
const {
  getConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
  searchConversations
} = require('../controllers/conversationController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getConversations)
  .post(protect, createConversation);

router.route('/search')
  .get(protect, searchConversations);

router.route('/:id')
  .get(protect, getConversation)
  .patch(protect, updateConversation)
  .delete(protect, deleteConversation);

module.exports = router;
