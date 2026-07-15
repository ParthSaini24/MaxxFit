const WorkoutLog = require('../models/WorkoutLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const { calculateWorkoutStreak } = require('../utils/streakHelper');

// @desc    Get all workout logs with stats
// @route   GET /api/workout-log
// @access  Private
const getWorkoutLogs = async (req, res, next) => {
  try {
    const [logs, workoutPlan] = await Promise.all([
      WorkoutLog.find({ user: req.user.id }).sort({ date: -1 }),
      WorkoutPlan.findOne({ user: req.user.id })
    ]);
    const { currentStreak, monthlyCount } = calculateWorkoutStreak(logs, workoutPlan);

    res.status(200).json({
      success: true,
      logs,
      currentStreak,
      monthlyCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new workout completion log
// @route   POST /api/workout-log
// @access  Private
const createWorkoutLog = async (req, res, next) => {
  try {
    const { date, workoutType, dayOfWeek, exercises, notes } = req.body;

    if (!workoutType || !dayOfWeek || !exercises || exercises.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Workout type, day of week, and exercises are required'
      });
    }

    const logDate = date ? new Date(date) : new Date();

    // Check if a workout has already been logged for this day
    const startOfDay = new Date(logDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(logDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const existingLog = await WorkoutLog.findOne({
      user: req.user.id,
      date: { $gte: startOfDay, $lte: endOfDay }
    });

    if (existingLog) {
      return res.status(400).json({
        success: false,
        error: 'A workout has already been logged for this day'
      });
    }

    const log = await WorkoutLog.create({
      user: req.user.id,
      date: logDate,
      workoutType,
      dayOfWeek,
      exercises,
      notes
    });

    res.status(201).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a workout completion log
// @route   DELETE /api/workout-log/:id
// @access  Private
const deleteWorkoutLog = async (req, res, next) => {
  try {
    const log = await WorkoutLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({ success: false, error: 'Workout log not found' });
    }

    // Make sure user owns the log
    if (log.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await log.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Workout log removed successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWorkoutLogs,
  createWorkoutLog,
  deleteWorkoutLog
};
