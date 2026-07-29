const Notification = require('../models/Notification');
const DailyLog = require('../models/DailyLog');
const WaterLog = require('../models/WaterLog');
const SleepLog = require('../models/SleepLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const User = require('../models/User');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// Generates notifications based on user logs and dynamic rules
const generateNotifications = async (userId, localHour) => {
  try {
    const todayStr = getLocalDateString(new Date());
    const user = await User.findById(userId);
    if (!user) return;

    const currentHour = localHour !== undefined ? localHour : new Date().getHours();

    // Helper function to save notification atomically
    const saveNotif = async (type, message, uniqueKey) => {
      try {
        await Notification.create({
          user: userId,
          type: type.startsWith('goal') ? 'goal_achievement' : 'reminder',
          message,
          date: todayStr,
          uniqueKey
        });
      } catch (err) {
        if (err.code !== 11000) {
          console.error('Error creating notification:', err);
        }
      }
    };

    // 1. Fetch Today's Daily Log (Food/Calories)
    const dailyLog = await DailyLog.findOne({ user: userId, date: todayStr });
    
    // Food Reminder: If noon or later and no food logged
    if (currentHour >= 12 && (!dailyLog || !dailyLog.foods || dailyLog.foods.length === 0)) {
      await saveNotif(
        'food_reminder',
        "Don't forget to track your meals for today in the Calorie Counter!",
        `${userId}-food_reminder-${todayStr}`
      );
    }
    
    // Calorie Goal Achieved: If calorie total is between 90% and 110% of goal
    if (dailyLog && dailyLog.totals.calories > 0 && dailyLog.goals.calories > 0) {
      const percentage = (dailyLog.totals.calories / dailyLog.goals.calories) * 100;
      if (percentage >= 90 && percentage <= 110) {
        await saveNotif(
          'goal_calories',
          `Awesome job! You hit your daily calorie target today (${dailyLog.totals.calories} / ${dailyLog.goals.calories} kcal).`,
          `${userId}-goal_calories-${todayStr}`
        );
      }
    }

    // 2. Fetch Today's Water Logs
    const waterLogs = await WaterLog.find({ user: userId, date: todayStr });
    const totalWater = waterLogs.reduce((sum, log) => sum + log.amount, 0);
    const waterGoal = user.profile?.waterGoal || 3000;

    // Water Reminder: If 4 PM or later and logged water is less than 50% of goal
    if (currentHour >= 16 && totalWater < waterGoal * 0.5) {
      await saveNotif(
        'water_reminder',
        `Stay hydrated! You have only logged ${totalWater}ml of water out of your ${waterGoal}ml goal today.`,
        `${userId}-water_reminder-${todayStr}`
      );
    }

    // Water Goal Achieved: If logged water meets or exceeds goal
    if (totalWater >= waterGoal) {
      await saveNotif(
        'goal_water',
        `Great job! You met your daily hydration target of ${waterGoal}ml today!`,
        `${userId}-goal_water-${todayStr}`
      );
    }

    // 3. Fetch Today's Sleep Logs
    const todaySleepLogs = await SleepLog.find({ user: userId, date: todayStr });
    const todaySleepHours = todaySleepLogs.reduce((sum, log) => sum + log.hoursSlept, 0);
    const sleepGoal = user.profile?.sleepGoal || 8;

    // Sleep Goal Achieved
    if (todaySleepHours >= sleepGoal) {
      await saveNotif(
        'goal_sleep',
        `Fantastic! You logged ${todaySleepHours} hours of sleep, meeting your daily sleep goal of ${sleepGoal} hours!`,
        `${userId}-goal_sleep-${todayStr}`
      );
    }

    // Yesterday's Sleep Reminder: If 9 AM or later and no sleep logged for yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);
    const yesterdaySleep = await SleepLog.findOne({ user: userId, date: yesterdayStr });

    if (currentHour >= 9 && !yesterdaySleep) {
      await saveNotif(
        'sleep_reminder',
        "Did you sleep well last night? Don't forget to log your sleep duration in the Sleep Tracker!",
        `${userId}-sleep_reminder-${todayStr}`
      );
    }

    // 4. Fetch Workout Plan and Today's Workout Logs
    const workoutPlan = await WorkoutPlan.findOne({ user: userId });
    const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dateObj = new Date(todayStr + 'T00:00:00');
    const dayName = daysOfWeek[dateObj.getDay()];
    const scheduledWorkout = workoutPlan?.weekSplit?.[dayName];

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const workoutLogged = await WorkoutLog.findOne({
      user: userId,
      date: { $gte: todayStart, $lte: todayEnd }
    });

    // Workout Reminder: If 6 PM or later, today is scheduled as a workout (not Rest), and no workout logged yet
    if (currentHour >= 18 && scheduledWorkout && scheduledWorkout.type !== 'Rest' && !workoutLogged) {
      await saveNotif(
        'workout_reminder',
        `Don't forget to complete and log your scheduled workout today: ${scheduledWorkout.type}!`,
        `${userId}-workout_reminder-${todayStr}`
      );
    }

    // Workout Completion notification
    if (workoutLogged) {
      await saveNotif(
        'goal_workout',
        `Way to go! You completed today's workout (${workoutLogged.workoutType}) and logged it successfully!`,
        `${userId}-goal_workout-${todayStr}`
      );
    }

  } catch (error) {
    console.error('Error generating notifications:', error);
  }
};

// @desc    Get user notifications (re-calculates current alerts first)
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const localHour = req.query.hour ? parseInt(req.query.hour) : undefined;
    
    // 1. Run checks to generate today's notifications
    await generateNotifications(req.user.id, localHour);

    // 2. Query recent notifications
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ timestamp: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const notif = await Notification.findById(req.params.id);

    if (!notif) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    if (notif.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    notif.read = true;
    await notif.save();

    res.status(200).json({
      success: true,
      notification: notif
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all user's notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, read: false },
      { read: true }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res, next) => {
  try {
    const notif = await Notification.findById(req.params.id);

    if (!notif) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    if (notif.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await Notification.deleteOne({ _id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  generateNotifications // Exported for testing purposes
};
