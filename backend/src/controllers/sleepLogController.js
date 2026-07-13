const SleepLog = require('../models/SleepLog');
const User = require('../models/User');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// Helper to generate the list of last 7 dates ending on a selected date
const getPast7DaysDates = (selectedDateStr) => {
  const dates = [];
  const baseDate = new Date(selectedDateStr + 'T00:00:00');
  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
};

// @desc    Get sleep logs for a specific date & past 7 days trend
// @route   GET /api/sleep
// @access  Private
const getSleepLogs = async (req, res, next) => {
  try {
    const date = req.query.date || getLocalDateString(new Date());

    // 1. Fetch logs for the selected date
    const logs = await SleepLog.find({ user: req.user.id, date }).sort({ timestamp: 1 });
    const totalHours = logs.reduce((sum, log) => sum + log.hoursSlept, 0);

    // 2. Fetch live sleep goal from user profile (default to 8)
    const user = await User.findById(req.user.id);
    const sleepGoal = user?.profile?.sleepGoal || 8;

    // 3. Fetch past 7 days logs for weekly trend chart
    const past7Days = getPast7DaysDates(date);
    const trendLogs = await SleepLog.find({
      user: req.user.id,
      date: { $in: past7Days }
    });

    const weeklyTrend = past7Days.map(d => {
      const dayLogs = trendLogs.filter(log => log.date === d);
      const hours = dayLogs.reduce((sum, log) => sum + log.hoursSlept, 0);
      const dateObj = new Date(d + 'T00:00:00');
      const label = dateObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
      
      const validQualityLogs = dayLogs.filter(log => log.quality !== undefined && log.quality !== null);
      const quality = validQualityLogs.length > 0
        ? Math.round((validQualityLogs.reduce((sum, log) => sum + log.quality, 0) / validQualityLogs.length) * 10) / 10
        : 0;

      return {
        date: d,
        label,
        hours: Math.round(hours * 10) / 10,
        quality
      };
    });

    res.status(200).json({
      success: true,
      date,
      logs,
      totalHours,
      sleepGoal,
      weeklyTrend
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a sleep log entry
// @route   POST /api/sleep
// @access  Private
const addSleepLog = async (req, res, next) => {
  try {
    const { hoursSlept, quality, bedtime, wakeTime, date } = req.body;

    if (hoursSlept === undefined || hoursSlept <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Please specify a valid sleep duration in hours'
      });
    }

    const logDate = date || getLocalDateString(new Date());

    const log = await SleepLog.create({
      user: req.user.id,
      date: logDate,
      hoursSlept: Number(hoursSlept),
      quality: quality ? Number(quality) : undefined,
      bedtime,
      wakeTime
    });

    res.status(201).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a sleep log entry
// @route   DELETE /api/sleep/:id
// @access  Private
const deleteSleepLog = async (req, res, next) => {
  try {
    const log = await SleepLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Sleep log not found'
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
      message: 'Sleep log entry deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update daily sleep goal override
// @route   PUT /api/sleep/goal
// @access  Private
const updateSleepGoal = async (req, res, next) => {
  try {
    const { sleepGoal } = req.body;

    if (!sleepGoal || sleepGoal < 4 || sleepGoal > 16) {
      return res.status(400).json({
        success: false,
        error: 'Sleep goal must be between 4 and 16 hours'
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (!user.profile) {
      user.profile = {};
    }
    user.profile.sleepGoal = sleepGoal;
    user.profile.sleepGoalOverride = sleepGoal;

    await user.save();

    res.status(200).json({
      success: true,
      sleepGoal
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSleepLogs,
  addSleepLog,
  deleteSleepLog,
  updateSleepGoal
};
