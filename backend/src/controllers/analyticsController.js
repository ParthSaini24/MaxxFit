const DailyLog = require('../models/DailyLog');
const SleepLog = require('../models/SleepLog');
const WaterLog = require('../models/WaterLog');
const WorkoutLog = require('../models/WorkoutLog');
const ProgressLog = require('../models/ProgressLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const { calculateWorkoutStreak } = require('../utils/streakHelper');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// @desc    Get user logs from all features for historical analytics
// @route   GET /api/analytics
// @access  Private
const getAnalyticsData = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 90;
    
    // Calculate start date
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const startDateStr = getLocalDateString(startDate);

    // Queries in parallel
    const [dailyLogs, sleepLogs, waterLogs, workoutLogs, progressLogs, workoutPlan, allWorkoutLogs] = await Promise.all([
      DailyLog.find({
        user: req.user.id,
        date: { $gte: startDateStr }
      }).sort({ date: 1 }),

      SleepLog.find({
        user: req.user.id,
        date: { $gte: startDateStr }
      }).sort({ date: 1 }),

      WaterLog.find({
        user: req.user.id,
        date: { $gte: startDateStr }
      }).sort({ date: 1 }),

      WorkoutLog.find({
        user: req.user.id,
        date: { $gte: startDate }
      }).sort({ date: 1 }),

      ProgressLog.find({
        user: req.user.id,
        date: { $gte: startDate }
      }).sort({ date: 1 }),

      WorkoutPlan.findOne({
        user: req.user.id
      }),

      WorkoutLog.find({
        user: req.user.id
      })
    ]);

    const { currentStreak: workoutStreak } = calculateWorkoutStreak(allWorkoutLogs, workoutPlan);

    res.status(200).json({
      success: true,
      dailyLogs,
      sleepLogs,
      waterLogs,
      workoutLogs,
      progressLogs,
      workoutStreak
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalyticsData };
