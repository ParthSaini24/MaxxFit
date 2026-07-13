const Challenge = require('../models/Challenge');
const UserChallenge = require('../models/UserChallenge');
const DailyLog = require('../models/DailyLog');
const SleepLog = require('../models/SleepLog');
const WaterLog = require('../models/WaterLog');
const WorkoutLog = require('../models/WorkoutLog');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// Seed templates helper
const seedTemplates = async () => {
  const count = await Challenge.countDocuments({ isTemplate: true });
  if (count === 0) {
    const templates = [
      {
        name: "30-Day Calorie Balance",
        description: "Stay within your daily calorie target budget for 30 days to build nutritional discipline.",
        type: "calories",
        targetValue: 1,
        duration: 30,
        isTemplate: true
      },
      {
        name: "7-Day Water Discipline",
        description: "Drink at least 3000ml of water every day for 7 days to stay fully hydrated.",
        type: "water",
        targetValue: 3000,
        duration: 7,
        isTemplate: true
      },
      {
        name: "14-Day Sleep Reset",
        description: "Get at least 8 hours of sleep every night for 14 days to maximize recovery and performance.",
        type: "sleep",
        targetValue: 8,
        duration: 14,
        isTemplate: true
      },
      {
        name: "21-Day Workout Consistency",
        description: "Log at least one workout on scheduled training days for 21 days straight.",
        type: "workout",
        targetValue: 1,
        duration: 21,
        isTemplate: true
      },
      {
        name: "14-Day Hydration Habit",
        description: "Drink at least 2500ml of water every day for 14 days to stabilize cellular recovery.",
        type: "water",
        targetValue: 2500,
        duration: 14,
        isTemplate: true
      },
      {
        name: "30-Day Sleep Mastery",
        description: "Get at least 7 hours of sleep every night for 30 days for sustained mental acuity.",
        type: "sleep",
        targetValue: 7,
        duration: 30,
        isTemplate: true
      },
      {
        name: "10-Day Active Habit",
        description: "Log a workout training entry daily for 10 days to build consistent morning routines.",
        type: "workout",
        targetValue: 1,
        duration: 10,
        isTemplate: true
      }
    ];
    await Challenge.create(templates);
    console.log("Predefined template challenges seeded successfully!");
  }
};

// Recalculate user challenge progress
const recalculateProgress = async (userChallenge, userId) => {
  const challenge = await Challenge.findById(userChallenge.challenge);
  if (!challenge) return;

  const startDate = new Date(userChallenge.startDate);
  const today = new Date();
  
  // Calculate total days in challenge timeline so far
  const totalDays = challenge.duration;
  
  // Generate date list
  const dateStrings = [];
  for (let i = 0; i < totalDays; i++) {
    const checkDate = new Date(startDate);
    checkDate.setDate(startDate.getDate() + i);
    dateStrings.push({
      dateStr: getLocalDateString(checkDate),
      rawDate: new Date(checkDate)
    });
  }

  // Determine start & end bounds for queries
  const startDateStr = getLocalDateString(startDate);
  const checkEndDate = new Date(startDate);
  checkEndDate.setDate(startDate.getDate() + totalDays);
  
  // Fetch logs
  const [dailyLogs, sleepLogs, waterLogs, workoutLogs] = await Promise.all([
    DailyLog.find({ user: userId, date: { $gte: startDateStr, $lt: getLocalDateString(checkEndDate) } }),
    SleepLog.find({ user: userId, date: { $gte: startDateStr, $lt: getLocalDateString(checkEndDate) } }),
    WaterLog.find({ user: userId, date: { $gte: startDateStr, $lt: getLocalDateString(checkEndDate) } }),
    WorkoutLog.find({ user: userId, date: { $gte: startDate, $lt: checkEndDate } })
  ]);

  // Maps for efficient lookup
  const dailyMap = {};
  dailyLogs.forEach(l => dailyMap[l.date] = l);

  const sleepMap = {};
  sleepLogs.forEach(s => {
    sleepMap[s.date] = (sleepMap[s.date] || 0) + s.hoursSlept;
  });

  const waterMap = {};
  waterLogs.forEach(w => {
    waterMap[w.date] = (waterMap[w.date] || 0) + w.amount;
  });

  const workoutMap = {};
  workoutLogs.forEach(w => {
    const dStr = getLocalDateString(new Date(w.date));
    workoutMap[dStr] = (workoutMap[dStr] || 0) + 1;
  });

  let daysCompleted = 0;
  let currentStreak = 0;
  const todayStr = getLocalDateString(today);

  for (let i = 0; i < totalDays; i++) {
    const { dateStr, rawDate } = dateStrings[i];
    
    // If the check date is in the future, stop evaluating progress/streak
    if (rawDate > today && dateStr !== todayStr) {
      break;
    }

    let isAdherent = false;

    if (challenge.type === 'water') {
      isAdherent = (waterMap[dateStr] || 0) >= challenge.targetValue;
    } else if (challenge.type === 'sleep') {
      isAdherent = (sleepMap[dateStr] || 0) >= challenge.targetValue;
    } else if (challenge.type === 'workout') {
      isAdherent = (workoutMap[dateStr] || 0) >= 1;
    } else if (challenge.type === 'calories') {
      const dailyLog = dailyMap[dateStr];
      isAdherent = dailyLog && dailyLog.totals?.calories > 0 && dailyLog.totals.calories <= dailyLog.goals.calories;
    }

    if (isAdherent) {
      daysCompleted++;
      currentStreak++;
    } else {
      // If day is before today, break/reset the streak
      if (dateStr !== todayStr) {
        currentStreak = 0;
      }
    }
  }

  // Update DB entry
  userChallenge.progress = daysCompleted;
  userChallenge.streak = currentStreak;

  if (daysCompleted >= challenge.duration) {
    userChallenge.status = 'completed';
    userChallenge.completedAt = new Date();
  } else if (new Date(startDate.getTime() + challenge.duration * 24 * 60 * 60 * 1000) < today) {
    // If the challenge duration window expired and they didn't meet the target, mark as failed
    userChallenge.status = 'failed';
  }

  await userChallenge.save();
};

// @desc    Get templates and user challenges (active and completed)
// @route   GET /api/challenges
// @access  Private
const getChallenges = async (req, res, next) => {
  try {
    await seedTemplates(); // Ensure seeded

    const templates = await Challenge.find({ isTemplate: true });

    // Fetch user challenges
    const userChallenges = await UserChallenge.find({ user: req.user.id }).populate('challenge');

    // Recalculate progress for active challenges dynamically
    for (let uc of userChallenges) {
      if (uc.status === 'active') {
        await recalculateProgress(uc, req.user.id);
      }
    }

    // Re-fetch populated challenges to get updated values
    const updatedUserChallenges = await UserChallenge.find({ user: req.user.id }).populate('challenge');

    const active = updatedUserChallenges.filter(uc => uc.status === 'active');
    const completed = updatedUserChallenges.filter(uc => uc.status === 'completed');
    const failed = updatedUserChallenges.filter(uc => uc.status === 'failed');

    res.status(200).json({
      success: true,
      templates,
      active,
      completed,
      failed
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Opt-in/Start a template challenge
// @route   POST /api/challenges/start/:id
// @access  Private
const startTemplateChallenge = async (req, res, next) => {
  try {
    const challengeId = req.params.id;
    const challenge = await Challenge.findById(challengeId);

    if (!challenge) {
      return res.status(404).json({ success: false, error: 'Challenge definition not found' });
    }

    // Check if user already has this challenge active
    const activeExists = await UserChallenge.findOne({
      user: req.user.id,
      challenge: challengeId,
      status: 'active'
    });

    if (activeExists) {
      return res.status(400).json({ success: false, error: 'You already have this challenge active!' });
    }

    const userChallenge = await UserChallenge.create({
      user: req.user.id,
      challenge: challengeId,
      startDate: new Date(),
      status: 'active'
    });

    // Run first progress calculations immediately
    await recalculateProgress(userChallenge, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Challenge started successfully!',
      userChallenge
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create and opt-in to a solo custom streak challenge
// @route   POST /api/challenges/custom
// @access  Private
const startCustomChallenge = async (req, res, next) => {
  try {
    const { name, type, targetStreak, targetValue } = req.body;

    if (!name || !type || !targetStreak) {
      return res.status(400).json({ success: false, error: 'Please provide name, type, and target streak length' });
    }

    // Set default target thresholds if not specified
    let val = targetValue;
    if (!val) {
      if (type === 'water') val = 3000;
      else if (type === 'sleep') val = 8;
      else val = 1; // workout & calories
    }

    // Create the custom challenge definition
    const challenge = await Challenge.create({
      name,
      description: `Custom streak goal: ${name}`,
      type,
      targetValue: Number(val),
      duration: Number(targetStreak),
      isTemplate: false
    });

    // Opt-in
    const userChallenge = await UserChallenge.create({
      user: req.user.id,
      challenge: challenge._id,
      startDate: new Date(),
      status: 'active'
    });

    await recalculateProgress(userChallenge, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Custom challenge created and started!',
      userChallenge
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel/delete an active user challenge
// @route   DELETE /api/challenges/cancel/:userChallengeId
// @access  Private
const cancelChallenge = async (req, res, next) => {
  try {
    const { userChallengeId } = req.params;
    const userChallenge = await UserChallenge.findOne({
      _id: userChallengeId,
      user: req.user.id
    }).populate('challenge');

    if (!userChallenge) {
      return res.status(404).json({ success: false, error: 'Active user challenge not found' });
    }

    if (userChallenge.status !== 'active') {
      return res.status(400).json({ success: false, error: 'Only active challenges can be cancelled' });
    }

    const challenge = userChallenge.challenge;

    // Remove UserChallenge to cancel the user's active progress
    await UserChallenge.deleteOne({ _id: userChallengeId });

    // If it was a non-template custom challenge, clean up the challenge definition
    if (challenge && !challenge.isTemplate) {
      await Challenge.deleteOne({ _id: challenge._id });
    }

    res.status(200).json({
      success: true,
      message: 'Challenge cancelled successfully!'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getChallenges,
  startTemplateChallenge,
  startCustomChallenge,
  cancelChallenge
};
