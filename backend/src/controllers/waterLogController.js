const WaterLog = require('../models/WaterLog');
const User = require('../models/User');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// @desc    Get water logs for a specific date
// @route   GET /api/water
// @access  Private
const getWaterLogs = async (req, res, next) => {
  try {
    const date = req.query.date || getLocalDateString(new Date());

    const logs = await WaterLog.find({ user: req.user.id, date }).sort({ timestamp: 1 });
    
    // Sum up today's logged water intake
    const totalAmount = logs.reduce((sum, log) => sum + log.amount, 0);

    // Fetch user goal (default to 3000 if not found)
    const user = await User.findById(req.user.id);
    const waterGoal = user?.profile?.waterGoal || 3000;

    res.status(200).json({
      success: true,
      date,
      logs,
      totalAmount,
      waterGoal
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a water log entry
// @route   POST /api/water
// @access  Private
const addWaterLog = async (req, res, next) => {
  try {
    const { amount, date, timestamp } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Please specify a valid water amount in ml'
      });
    }

    const logDate = date || getLocalDateString(new Date());

    const log = await WaterLog.create({
      user: req.user.id,
      date: logDate,
      amount,
      timestamp: timestamp || new Date()
    });

    res.status(201).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a water log entry
// @route   DELETE /api/water/:id
// @access  Private
const deleteWaterLog = async (req, res, next) => {
  try {
    const log = await WaterLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Water log not found'
      });
    }

    // Check ownership
    if (log.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized'
      });
    }

    await log.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Water log entry deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update daily water goal
// @route   PUT /api/water/goal
// @access  Private
const updateWaterGoal = async (req, res, next) => {
  try {
    const { waterGoal } = req.body;

    if (!waterGoal || waterGoal < 500) {
      return res.status(400).json({
        success: false,
        error: 'Water goal must be at least 500ml'
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (!user.profile) {
      user.profile = {};
    }
    user.profile.waterGoal = waterGoal;
    user.profile.waterGoalOverride = waterGoal;

    await user.save();

    res.status(200).json({
      success: true,
      waterGoal
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWaterLogs,
  addWaterLog,
  deleteWaterLog,
  updateWaterGoal
};
