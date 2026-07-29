const mongoose = require('mongoose');
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const WorkoutLog = require('../models/WorkoutLog');
const WaterLog = require('../models/WaterLog');
const SleepLog = require('../models/SleepLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const DailyXP = require('../models/DailyXP');
const XPTransaction = require('../models/XPTransaction');
const LeagueEvent = require('../models/LeagueEvent');
const LifetimeStats = require('../models/LifetimeStats');
const LeagueHistory = require('../models/LeagueHistory');
const Notification = require('../models/Notification');

const { calculateDailyXP } = require('./xpEngine');
const { calculateWorkoutStreak } = require('../utils/streakHelper');
const {
  XP_RULE_VERSION,
  getLeagueByXP,
  getLeagueById,
  compareLeagues
} = require('../config/leagueConfig');
const { calculateMetrics } = require('../controllers/profileController');

// In-memory locks to prevent concurrent executions for the same target date
const activeProcessingLocks = new Set();

/**
 * Formats a Date object as YYYY-MM-DD
 */
const formatDateStr = (dateObj) => {
  const d = new Date(dateObj);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Gets yesterday's date string in YYYY-MM-DD
 */
const getYesterdayDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateStr(d);
};

/**
 * Process daily XP for a single user for a target date (YYYY-MM-DD)
 * Supports delta-based safe recalculations and MongoDB transactions
 * 
 * @param {string|object} userId
 * @param {string} dateStr YYYY-MM-DD
 * @param {object} [opts] Options
 * @param {object} [opts.session] Active Mongoose ClientSession
 * @returns {object} Processing summary
 */
const processDailyXPForUser = async (userId, dateStr, opts = {}) => {
  const targetDateStr = dateStr || getYesterdayDateString();
  const session = opts.session || null;

  const user = await User.findById(userId).session(session);
  if (!user) {
    return { success: false, reason: 'User not found' };
  }

  // 1. Gather User Logs for targetDateStr
  const [
    dailyLog,
    allWorkoutLogs,
    workoutPlan,
    waterLogs,
    sleepLogs
  ] = await Promise.all([
    DailyLog.findOne({ user: user._id, date: targetDateStr }).session(session),
    WorkoutLog.find({ user: user._id }).sort({ date: -1 }).session(session),
    WorkoutPlan.findOne({ user: user._id }).session(session),
    WaterLog.find({ user: user._id, date: targetDateStr }).session(session),
    SleepLog.find({ user: user._id, date: targetDateStr }).session(session)
  ]);

  // Workout completed
  const workoutLogsForDate = allWorkoutLogs.filter(w => {
    if (!w.date) return false;
    return formatDateStr(w.date) === targetDateStr;
  });
  const workoutCompleted = workoutLogsForDate.length > 0;

  // Calories goal completed
  const userMetrics = calculateMetrics(user.profile) || {};
  const targetCalories = dailyLog?.goals?.calories || userMetrics.targets?.calories || 2000;
  const consumedCalories = dailyLog?.totals?.calories || 0;
  const caloriesGoalCompleted = consumedCalories >= targetCalories && consumedCalories > 0;

  // Water goal completed
  const targetWater = user.profile?.waterGoal || 3000;
  const consumedWater = waterLogs.reduce((sum, w) => sum + (w.amount || 0), 0);
  const waterGoalCompleted = consumedWater >= targetWater;

  // Sleep goal completed
  const targetSleep = user.profile?.sleepGoal || 8;
  const hoursSlept = sleepLogs.reduce((sum, s) => sum + (s.hoursSlept || 0), 0);
  const sleepGoalCompleted = hoursSlept >= targetSleep;

  // Streak calculation
  const streakRes = calculateWorkoutStreak(allWorkoutLogs, workoutPlan);
  const currentStreak = streakRes.currentStreak || 0;

  // 2. Compute XP via xpEngine
  const activity = {
    workoutCompleted,
    caloriesGoalCompleted,
    waterGoalCompleted,
    sleepGoalCompleted,
    currentStreak
  };

  const breakdown = calculateDailyXP(activity);

  // 3. Safe Recalculation Check (Delta Engine)
  const existingDailyXP = await DailyXP.findOne({ user: user._id, date: targetDateStr }).session(session);

  let previousDailyTotalXP = 0;
  if (existingDailyXP) {
    previousDailyTotalXP = existingDailyXP.totalXP;
  }

  const deltaXP = breakdown.totalXP - previousDailyTotalXP;

  // 4. Update User State
  const oldXP = user.currentXP || 0;
  const newXP = Math.max(0, oldXP + deltaXP); // Guarantee XP never drops below 0

  const oldLeague = getLeagueById(user.currentLeagueId || 'rookie_1');
  const newLeague = getLeagueByXP(newXP);

  const newHighestXP = Math.max(user.highestXP || 0, newXP);
  const oldHighestLeagueId = user.highestLeagueId || 'rookie_1';
  const isHigherLeague = compareLeagues(newLeague.id, oldHighestLeagueId) > 0;
  const newHighestLeagueId = isHigherLeague ? newLeague.id : oldHighestLeagueId;

  user.currentXP = newXP;
  user.currentLeagueId = newLeague.id;
  user.highestXP = newHighestXP;
  user.highestLeagueId = newHighestLeagueId;
  user.lastXPProcessedDate = targetDateStr;

  await user.save({ session });

  // 5. Update or Create DailyXP Summary
  await DailyXP.findOneAndUpdate(
    { user: user._id, date: targetDateStr },
    {
      $set: {
        workoutXP: breakdown.rewards.workout,
        calorieXP: breakdown.rewards.calories,
        waterXP: breakdown.rewards.water,
        sleepXP: breakdown.rewards.sleep,
        streakXP: breakdown.streakBonus,
        deductionXP: breakdown.deductions.workout + breakdown.deductions.calories + breakdown.deductions.water,
        totalXP: breakdown.totalXP,
        xpRuleVersion: XP_RULE_VERSION,
        processedAt: new Date()
      }
    },
    { upsert: true, new: true, session }
  );

  // 6. Write Immutable XPTransaction Audit Trail
  // Clear previous non-manual transactions for this user and date to allow recalculation replacement
  await XPTransaction.deleteMany({ user: user._id, date: targetDateStr, type: { $ne: 'manual' } }).session(session);

  const transactionsToCreate = [];

  if (workoutCompleted) {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'workout',
      xpChange: breakdown.rewards.workout,
      description: 'Workout completed',
      xpRuleVersion: XP_RULE_VERSION
    });
  } else {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'deduction',
      xpChange: breakdown.deductions.workout,
      description: 'Workout not completed',
      xpRuleVersion: XP_RULE_VERSION
    });
  }

  if (caloriesGoalCompleted) {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'calories',
      xpChange: breakdown.rewards.calories,
      description: 'Calories goal met',
      xpRuleVersion: XP_RULE_VERSION
    });
  } else {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'deduction',
      xpChange: breakdown.deductions.calories,
      description: 'Calories goal missed',
      xpRuleVersion: XP_RULE_VERSION
    });
  }

  if (waterGoalCompleted) {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'water',
      xpChange: breakdown.rewards.water,
      description: 'Water goal met',
      xpRuleVersion: XP_RULE_VERSION
    });
  } else {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'deduction',
      xpChange: breakdown.deductions.water,
      description: 'Water goal missed',
      xpRuleVersion: XP_RULE_VERSION
    });
  }

  if (sleepGoalCompleted) {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'sleep',
      xpChange: breakdown.rewards.sleep,
      description: 'Sleep goal met',
      xpRuleVersion: XP_RULE_VERSION
    });
  }

  if (breakdown.streakBonus > 0) {
    transactionsToCreate.push({
      user: user._id,
      date: targetDateStr,
      type: 'streak',
      xpChange: breakdown.streakBonus,
      description: '30+ day streak bonus',
      xpRuleVersion: XP_RULE_VERSION
    });
  }

  if (transactionsToCreate.length > 0) {
    await XPTransaction.insertMany(transactionsToCreate, { session });
  }

  // 7. Handle League Promotions and Demotions (LeagueEvent + Notifications)
  const leagueComp = compareLeagues(newLeague.id, oldLeague.id);
  let isPromotion = false;
  let isDemotion = false;

  if (leagueComp > 0) {
    isPromotion = true;
    await LeagueEvent.create([{
      user: user._id,
      date: targetDateStr,
      type: 'promotion',
      oldLeagueId: oldLeague.id,
      newLeagueId: newLeague.id,
      xpAtEvent: newXP,
      reason: 'XP Progression',
      season: user.seasonYear
    }], { session });

    // Send promotion notification
    const notificationKey = `${user._id}-promotion-${newLeague.id}-${targetDateStr}`;
    await Notification.findOneAndUpdate(
      { uniqueKey: notificationKey },
      {
        user: user._id,
        type: 'goal_achievement',
        message: `🎉 League Promotion! Congratulations, you have advanced to ${newLeague.name}!`,
        date: targetDateStr,
        uniqueKey: notificationKey,
        timestamp: new Date()
      },
      { upsert: true, session }
    );
  } else if (leagueComp < 0) {
    isDemotion = true;
    await LeagueEvent.create([{
      user: user._id,
      date: targetDateStr,
      type: 'demotion',
      oldLeagueId: oldLeague.id,
      newLeagueId: newLeague.id,
      xpAtEvent: newXP,
      reason: 'XP Reduction',
      season: user.seasonYear
    }], { session });

    // Send demotion notification
    const notificationKey = `${user._id}-demotion-${newLeague.id}-${targetDateStr}`;
    await Notification.findOneAndUpdate(
      { uniqueKey: notificationKey },
      {
        user: user._id,
        type: 'alert',
        message: `⚠️ League Demotion: You have moved to ${newLeague.name}. Keep logging daily to rank back up!`,
        date: targetDateStr,
        uniqueKey: notificationKey,
        timestamp: new Date()
      },
      { upsert: true, session }
    );
  }

  // Notification for 30+ day streak bonus
  if (breakdown.streakBonus > 0) {
    const streakKey = `${user._id}-streak-bonus-${targetDateStr}`;
    await Notification.findOneAndUpdate(
      { uniqueKey: streakKey },
      {
        user: user._id,
        type: 'streak',
        message: `🔥 30+ Day Streak Bonus! Earned +50 bonus XP today!`,
        date: targetDateStr,
        uniqueKey: streakKey,
        timestamp: new Date()
      },
      { upsert: true, session }
    );
  }

  // 8. Update LifetimeStats
  const positiveGain = Math.max(0, deltaXP);
  await LifetimeStats.findOneAndUpdate(
    { user: user._id },
    {
      $inc: {
        lifetimeXP: positiveGain,
        totalWorkoutsCompleted: workoutCompleted ? 1 : 0,
        totalCaloriesGoalsCompleted: caloriesGoalCompleted ? 1 : 0,
        totalWaterGoalsCompleted: waterGoalCompleted ? 1 : 0,
        totalSleepGoalsCompleted: sleepGoalCompleted ? 1 : 0,
        totalDaysTracked: existingDailyXP ? 0 : 1,
        totalLeaguePromotions: isPromotion ? 1 : 0
      },
      $max: {
        longestEverStreak: currentStreak
      },
      $setOnInsert: {
        firstLoginDate: new Date()
      }
    },
    { upsert: true, new: true, session }
  );

  // 9. Update LeagueHistory for target year
  const targetYear = parseInt(targetDateStr.split('-')[0]) || new Date().getFullYear();
  const yearStart = new Date(targetYear, 0, 1);
  const yearEnd = new Date(targetYear, 11, 31, 23, 59, 59);

  await LeagueHistory.findOneAndUpdate(
    { user: user._id, year: targetYear },
    {
      $set: {
        totalXP: newXP,
        highestXP: user.highestXP,
        highestLeagueId: user.highestLeagueId,
        xpRuleVersion: XP_RULE_VERSION
      },
      $inc: {
        totalXPEarned: breakdown.earnedRewards,
        totalXPLost: Math.abs(breakdown.deductions.workout + breakdown.deductions.calories + breakdown.deductions.water),
        totalRewards: breakdown.earnedRewards,
        totalDeductions: Math.abs(breakdown.deductions.workout + breakdown.deductions.calories + breakdown.deductions.water),
        daysActive: (workoutCompleted || caloriesGoalCompleted || waterGoalCompleted || sleepGoalCompleted) ? 1 : 0,
        daysMissed: (!workoutCompleted && !caloriesGoalCompleted && !waterGoalCompleted && !sleepGoalCompleted) ? 1 : 0,
        leaguePromotions: isPromotion ? 1 : 0,
        leagueDemotions: isDemotion ? 1 : 0
      },
      $max: {
        highestStreak: currentStreak,
        longestWorkoutStreak: streakRes.currentStreak || 0
      },
      $setOnInsert: {
        seasonStartedAt: yearStart,
        seasonEndedAt: yearEnd
      }
    },
    { upsert: true, new: true, session }
  );

  return {
    success: true,
    userId: user._id,
    date: targetDateStr,
    breakdown,
    deltaXP,
    oldXP,
    newXP,
    oldLeague: oldLeague.name,
    newLeague: newLeague.name,
    isPromotion,
    isDemotion
  };
};

/**
 * Wrapper executing processDailyXPForUser inside a MongoDB transaction, with graceful fallback.
 */
const processDailyXPForUserTransactional = async (userId, dateStr) => {
  let session = null;
  try {
    session = await mongoose.startSession();
    let result = null;

    await session.withTransaction(async () => {
      result = await processDailyXPForUser(userId, dateStr, { session });
    });

    return result;
  } catch (err) {
    // Graceful fallback for standalone MongoDB instances without replica sets
    if (err.message && (err.message.includes('replica set') || err.message.includes('Transaction numbers'))) {
      console.warn('[XP Processor Warning] MongoDB transactions unavailable on current setup. Running fallback without session.');
      return await processDailyXPForUser(userId, dateStr);
    }
    throw err;
  } finally {
    if (session) {
      session.endSession();
    }
  }
};

/**
 * Process daily XP for all users in the system for a given target date
 * Protected by concurrency lock per processing date
 * 
 * @param {string} [dateStr] YYYY-MM-DD
 * @returns {object} Aggregate processing results
 */
const processDailyXPForAllUsers = async (dateStr) => {
  const targetDateStr = dateStr || getYesterdayDateString();

  if (activeProcessingLocks.has(targetDateStr)) {
    console.warn(`[XP Processor] Processing already active for date ${targetDateStr}. Aborting concurrent request.`);
    return {
      success: false,
      reason: `Processing lock active for ${targetDateStr}`,
      targetDateStr
    };
  }

  activeProcessingLocks.add(targetDateStr);

  try {
    const users = await User.find({ isOnboarded: true }).select('_id email currentXP lastXPProcessedDate');
    const results = [];

    for (const user of users) {
      try {
        const res = await processDailyXPForUserTransactional(user._id, targetDateStr);
        results.push(res);
      } catch (userErr) {
        console.error(`[XP Processor Error] Failed for user ${user._id}: ${userErr.message}`);
        results.push({ success: false, userId: user._id, error: userErr.message });
      }
    }

    return {
      success: true,
      targetDateStr,
      totalUsers: users.length,
      processedCount: results.filter(r => r.success).length,
      results
    };
  } finally {
    activeProcessingLocks.delete(targetDateStr);
  }
};

module.exports = {
  processDailyXPForUser,
  processDailyXPForUserTransactional,
  processDailyXPForAllUsers,
  getYesterdayDateString,
  formatDateStr
};
