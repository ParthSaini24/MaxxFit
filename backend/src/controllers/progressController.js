const ProgressLog = require('../models/ProgressLog');
const User = require('../models/User');

// Helper function to sync user's current profile weight with their latest progress log
const syncProfileWeight = async (userId) => {
  try {
    const latestLog = await ProgressLog.findOne({ user: userId }).sort({ date: -1 });
    if (latestLog) {
      const user = await User.findById(userId);
      if (user) {
        if (!user.profile) {
          user.profile = {};
        }
        user.profile.weight = latestLog.weight;
        await user.save();
      }
    }
  } catch (err) {
    console.error('Error syncing profile weight:', err);
  }
};

// @desc    Get all progress logs for a user
// @route   GET /api/progress
// @access  Private
const getProgressLogs = async (req, res, next) => {
  try {
    const logs = await ProgressLog.find({ user: req.user.id }).sort({ date: 1 });
    res.status(200).json({
      success: true,
      logs
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new progress log
// @route   POST /api/progress
// @access  Private
const createProgressLog = async (req, res, next) => {
  try {
    const { date, weight, measurements, photoUrl } = req.body;

    if (!weight) {
      return res.status(400).json({ success: false, error: 'Weight is required' });
    }

    const numWeight = Number(weight);
    if (isNaN(numWeight) || numWeight < 20 || numWeight > 300) {
      return res.status(400).json({ success: false, error: 'Weight must be between 20 and 300 kg' });
    }

    const log = await ProgressLog.create({
      user: req.user.id,
      date: date || new Date(),
      weight: numWeight,
      measurements: measurements || {},
      photoUrl
    });

    await syncProfileWeight(req.user.id);

    res.status(201).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a progress log
// @route   PUT /api/progress/:id
// @access  Private
const updateProgressLog = async (req, res, next) => {
  try {
    const { date, weight, measurements, photoUrl } = req.body;
    let log = await ProgressLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({ success: false, error: 'Progress log not found' });
    }

    // Make sure user owns the log
    if (log.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    if (weight !== undefined) {
      const numWeight = Number(weight);
      if (isNaN(numWeight) || numWeight < 20 || numWeight > 300) {
        return res.status(400).json({ success: false, error: 'Weight must be between 20 and 300 kg' });
      }
    }

    log.date = date || log.date;
    log.weight = weight !== undefined ? Number(weight) : log.weight;
    log.measurements = measurements !== undefined ? measurements : log.measurements;
    log.photoUrl = photoUrl !== undefined ? photoUrl : log.photoUrl;

    await log.save();
    await syncProfileWeight(req.user.id);

    res.status(200).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a progress log
// @route   DELETE /api/progress/:id
// @access  Private
const deleteProgressLog = async (req, res, next) => {
  try {
    const log = await ProgressLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({ success: false, error: 'Progress log not found' });
    }

    // Make sure user owns the log
    if (log.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await log.deleteOne();
    await syncProfileWeight(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Progress log removed successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProgressLogs,
  createProgressLog,
  updateProgressLog,
  deleteProgressLog
};
