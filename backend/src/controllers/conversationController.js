const Conversation = require('../models/Conversation');
const ChatMessage = require('../models/ChatMessage');

// @desc    Get all conversations for user
// @route   GET /api/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50; // Increased limit to get more items by default
    const skip = (page - 1) * limit;

    const conversations = await Conversation.find({ user: req.user.id })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Conversation.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      count: conversations.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      conversations
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single conversation with populated messages
// @route   GET /api/conversations/:id
// @access  Private
const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, user: req.user.id });
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // Lazy load messages for this conversation
    const messages = await ChatMessage.find({ conversation: conversation._id }).sort({ timestamp: 1 });

    res.status(200).json({
      success: true,
      conversation,
      messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new conversation
// @route   POST /api/conversations
// @access  Private
const createConversation = async (req, res, next) => {
  try {
    const title = req.body.title || 'New Chat';
    const conversation = await Conversation.create({
      user: req.user.id,
      title
    });

    res.status(201).json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rename a conversation title
// @route   PATCH /api/conversations/:id
// @access  Private
const updateConversation = async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title || title.trim() === '') {
      return res.status(400).json({ success: false, error: 'Please enter a title' });
    }

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { title: title.trim() },
      { new: true, runValidators: true }
    );

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    res.status(200).json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a conversation and all its messages
// @route   DELETE /api/conversations/:id
// @access  Private
const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, user: req.user.id });
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // Remove all associated chat messages
    await ChatMessage.deleteMany({ conversation: conversation._id });

    // Remove conversation
    await conversation.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Conversation and all its messages deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Search conversations by title or message content
// @route   GET /api/conversations/search
// @access  Private
const searchConversations = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.status(400).json({ success: false, error: 'Please enter a search query' });
    }

    const queryStr = q.trim();
    const escapedQuery = queryStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // 1. Find chat messages matching the search term
    const matchedMessages = await ChatMessage.find({
      user: req.user.id,
      content: { $regex: escapedQuery, $options: 'i' }
    }).select('conversation');

    const matchedConvIds = matchedMessages
      .map(m => m.conversation)
      .filter(id => id != null);

    // 2. Fetch conversations matching either the title OR having matching messages
    const conversations = await Conversation.find({
      user: req.user.id,
      $or: [
        { title: { $regex: escapedQuery, $options: 'i' } },
        { _id: { $in: matchedConvIds } }
      ]
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: conversations.length,
      conversations
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
  searchConversations
};
