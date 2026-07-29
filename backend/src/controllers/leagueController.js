const User = require('../models/User');
const DailyXP = require('../models/DailyXP');
const XPTransaction = require('../models/XPTransaction');
const LeagueEvent = require('../models/LeagueEvent');
const LifetimeStats = require('../models/LifetimeStats');
const LeagueHistory = require('../models/LeagueHistory');
const WorkoutLog = require('../models/WorkoutLog');
const WorkoutPlan = require('../models/WorkoutPlan');

const {
  getLeagueByXP,
  getLeagueById,
  calculateStars,
  getFormattedLeagueTitle,
  getNextLeague,
  getRemainingXP,
  compareLeagues,
  XP_RULE_VERSION
} = require('../config/leagueConfig');

const { processDailyXPForUserTransactional, processDailyXPForAllUsers } = require('../services/dailyXpProcessor');
const { resetSeasonForYear } = require('../services/seasonReset');
const { calculateWorkoutStreak } = require('../utils/streakHelper');

// @desc    Get user's current league status
// @route   GET /api/league/status
// @access  Private
const getLeagueStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const currentXP = user.currentXP || 0;
    const currentLeague = getLeagueByXP(currentXP);
    const highestLeague = getLeagueById(user.highestLeagueId || 'rookie_1');
    const stars = calculateStars(currentXP);
    const formattedTitle = getFormattedLeagueTitle(currentXP);
    const nextLeague = getNextLeague(currentXP);
    const remainingXP = getRemainingXP(currentXP);

    res.status(200).json({
      success: true,
      currentXP,
      currentLeague,
      highestLeague,
      highestXP: user.highestXP || 0,
      stars,
      formattedTitle,
      nextLeague,
      remainingXP,
      seasonYear: user.seasonYear || new Date().getFullYear(),
      hasSeenLeagueIntro: !!user.hasSeenLeagueIntro
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's progression breakdown & estimated promotion time
// @route   GET /api/league/progress
// @access  Private
const getLeagueProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const currentXP = user.currentXP || 0;
    const currentLeague = getLeagueByXP(currentXP);
    const nextLeague = getNextLeague(currentXP);
    const remainingXP = getRemainingXP(currentXP);

    let progressPercentage = 100;
    if (nextLeague && currentLeague.maxXP !== Infinity) {
      const range = (currentLeague.maxXP - currentLeague.minXP + 1);
      const gainedInTier = currentXP - currentLeague.minXP;
      progressPercentage = Math.min(100, Math.max(0, Math.round((gainedInTier / range) * 100)));
    }

    // Estimate days to promotion based on 30-day average daily XP
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentDailySummaries = await DailyXP.find({
      user: req.user.id,
      processedAt: { $gte: thirtyDaysAgo }
    });

    let avgDailyXP = 25; // Default estimate
    if (recentDailySummaries.length > 0) {
      const sum = recentDailySummaries.reduce((acc, d) => acc + d.totalXP, 0);
      avgDailyXP = Math.max(1, Math.round(sum / recentDailySummaries.length));
    }

    let estimatedDaysToPromotion = 0;
    if (nextLeague && remainingXP > 0) {
      estimatedDaysToPromotion = Math.ceil(remainingXP / avgDailyXP);
    }

    res.status(200).json({
      success: true,
      currentLeague,
      nextLeague,
      remainingXP,
      progressPercentage,
      averageDailyXP: avgDailyXP,
      estimatedDaysToPromotion
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's active season metadata & countdown
// @route   GET /api/league/season
// @access  Private
const getSeasonInfo = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const currentCalYear = new Date().getFullYear();

    // Auto-heal if seasonYear was set in the future by test scripts
    if (!user.seasonYear || user.seasonYear > currentCalYear) {
      user.seasonYear = currentCalYear;
      user.seasonStartedAt = new Date(currentCalYear, 0, 1);
      user.seasonEndsAt = new Date(currentCalYear, 11, 31, 23, 59, 59);
      await user.save();
    }

    const seasonYear = user.seasonYear;
    const seasonStartedAt = user.seasonStartedAt || new Date(seasonYear, 0, 1);
    const seasonEndsAt = user.seasonEndsAt || new Date(seasonYear, 11, 31, 23, 59, 59);

    const now = new Date();
    const diffMs = seasonEndsAt.getTime() - now.getTime();
    const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    res.status(200).json({
      success: true,
      seasonYear,
      seasonStartedAt,
      seasonEndsAt,
      daysRemaining,
      currentSeasonXP: user.currentXP || 0,
      highestSeasonXP: user.highestXP || 0
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get aggregated comprehensive statistics
// @route   GET /api/league/stats
// @access  Private
const getLeagueStats = async (req, res, next) => {
  try {
    const [user, lifetimeStats, dailySummaries, workoutLogs, workoutPlan] = await Promise.all([
      User.findById(req.user.id),
      LifetimeStats.findOne({ user: req.user.id }),
      DailyXP.find({ user: req.user.id }),
      WorkoutLog.find({ user: req.user.id }),
      WorkoutPlan.findOne({ user: req.user.id })
    ]);

    const streakInfo = calculateWorkoutStreak(workoutLogs, workoutPlan);
    const currentStreak = streakInfo.currentStreak || 0;

    let totalXPEarned = 0;
    let totalXPLost = 0;

    dailySummaries.forEach(d => {
      if (d.totalXP > 0) {
        totalXPEarned += d.totalXP;
      } else {
        totalXPLost += Math.abs(d.totalXP);
      }
    });

    const currentLeague = getLeagueByXP(user.currentXP || 0);
    const highestLeague = getLeagueById(user.highestLeagueId || 'rookie_1');

    res.status(200).json({
      success: true,
      currentXP: user.currentXP || 0,
      currentLeague,
      highestLeague,
      highestXP: user.highestXP || 0,
      currentStreak,
      longestStreak: Math.max(currentStreak, lifetimeStats?.longestEverStreak || 0),
      totalXPEarned: lifetimeStats?.lifetimeXP || totalXPEarned,
      totalXPLost,
      totalLeaguePromotions: lifetimeStats?.totalLeaguePromotions || 0,
      processedDays: dailySummaries.length,
      seasonYear: user.seasonYear || new Date().getFullYear(),
      seasonStartedAt: user.seasonStartedAt || new Date(new Date().getFullYear(), 0, 1),
      seasonEndsAt: user.seasonEndsAt || new Date(new Date().getFullYear(), 11, 31, 23, 59, 59)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get leaderboards (Global / Friends, Season / All-Time)
// @route   GET /api/league/leaderboard
// @access  Private
const getLeaderboard = async (req, res, next) => {
  try {
    const scope = req.query.scope || 'global';
    const timeframe = req.query.timeframe || 'season';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let leaderboardEntries = [];
    let total = 0;

    if (timeframe === 'all_time') {
      total = await LifetimeStats.countDocuments();
      const statsDocs = await LifetimeStats.find()
        .sort({ lifetimeXP: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'profile email currentLeagueId');

      leaderboardEntries = statsDocs.map((doc, idx) => {
        const u = doc.user || {};
        const league = getLeagueByXP(doc.lifetimeXP);
        return {
          rank: skip + idx + 1,
          userId: u._id,
          username: u.profile?.name || u.email?.split('@')[0] || 'User',
          avatar: u.profile?.gender || 'default',
          league,
          xp: doc.lifetimeXP,
          currentStreak: doc.longestEverStreak || 0
        };
      });
    } else {
      // Season Leaderboard
      total = await User.countDocuments({ isOnboarded: true });
      const users = await User.find({ isOnboarded: true })
        .sort({ currentXP: -1 })
        .skip(skip)
        .limit(limit)
        .select('profile email currentXP currentLeagueId highestXP');

      leaderboardEntries = users.map((u, idx) => {
        const league = getLeagueByXP(u.currentXP || 0);
        return {
          rank: skip + idx + 1,
          userId: u._id,
          username: u.profile?.name || u.email?.split('@')[0] || 'User',
          avatar: u.profile?.gender || 'default',
          league,
          xp: u.currentXP || 0,
          currentStreak: 0
        };
      });
    }

    res.status(200).json({
      success: true,
      scope,
      timeframe,
      page,
      limit,
      total,
      leaderboard: leaderboardEntries
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's XP transactions
// @route   GET /api/league/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      XPTransaction.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      XPTransaction.countDocuments({ user: req.user.id })
    ]);

    res.status(200).json({
      success: true,
      page,
      limit,
      total,
      transactions
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's daily XP summaries
// @route   GET /api/league/daily-summaries
// @access  Private
const getDailySummaries = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [dailySummaries, total] = await Promise.all([
      DailyXP.find({ user: req.user.id })
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit),
      DailyXP.countDocuments({ user: req.user.id })
    ]);

    res.status(200).json({
      success: true,
      page,
      limit,
      total,
      dailySummaries
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's league promotion & demotion events
// @route   GET /api/league/events
// @access  Private
const getLeagueEvents = async (req, res, next) => {
  try {
    const events = await LeagueEvent.find({ user: req.user.id }).sort({ createdAt: -1 });

    const formattedEvents = events.map(e => ({
      ...e.toObject(),
      oldLeague: getLeagueById(e.oldLeagueId),
      newLeague: getLeagueById(e.newLeagueId)
    }));

    res.status(200).json({
      success: true,
      events: formattedEvents
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's archived yearly league history
// @route   GET /api/league/history
// @access  Private
const getLeagueHistory = async (req, res, next) => {
  try {
    const currentYear = new Date().getFullYear();
    // Archives should only contain completed past seasons (year < currentYear)
    const history = await LeagueHistory.find({ user: req.user.id, year: { $lt: currentYear } }).sort({ year: -1 });

    const formattedHistory = history.map(h => ({
      ...h.toObject(),
      highestLeague: getLeagueById(h.highestLeagueId)
    }));

    res.status(200).json({
      success: true,
      history: formattedHistory
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Manual XP adjustment (Admin / Dev)
// @route   POST /api/league/manual-adjust
// @access  Private (Admin)
const manualXPAdjustment = async (req, res, next) => {
  try {
    const { targetUserId, xpChange, reason } = req.body;

    if (!targetUserId || xpChange === undefined) {
      return res.status(400).json({ success: false, error: 'targetUserId and xpChange are required' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Target user not found' });
    }

    const previousXP = user.currentXP || 0;
    const newXP = Math.max(0, previousXP + parseInt(xpChange));

    const oldLeague = getLeagueById(user.currentLeagueId || 'rookie_1');
    const newLeague = getLeagueByXP(newXP);

    user.currentXP = newXP;
    user.currentLeagueId = newLeague.id;
    if (newXP > (user.highestXP || 0)) {
      user.highestXP = newXP;
      user.highestLeagueId = newLeague.id;
    }

    await user.save();

    const todayStr = new Date().toISOString().split('T')[0];

    const transaction = await XPTransaction.create({
      user: user._id,
      date: todayStr,
      type: 'manual',
      xpChange: parseInt(xpChange),
      description: reason || 'Manual Admin XP adjustment',
      adminId: req.user.id,
      previousXP,
      newXP,
      xpRuleVersion: XP_RULE_VERSION
    });

    const comp = compareLeagues(newLeague.id, oldLeague.id);
    if (comp > 0) {
      await LeagueEvent.create({
        user: user._id,
        date: todayStr,
        type: 'promotion',
        oldLeagueId: oldLeague.id,
        newLeagueId: newLeague.id,
        xpAtEvent: newXP,
        reason: reason || 'Manual Adjustment Promotion',
        season: user.seasonYear
      });
    } else if (comp < 0) {
      await LeagueEvent.create({
        user: user._id,
        date: todayStr,
        type: 'demotion',
        oldLeagueId: oldLeague.id,
        newLeagueId: newLeague.id,
        xpAtEvent: newXP,
        reason: reason || 'Manual Adjustment Demotion',
        season: user.seasonYear
      });
    }

    res.status(200).json({
      success: true,
      message: 'Manual XP adjustment successful',
      previousXP,
      newXP,
      transaction,
      oldLeague: oldLeague.name,
      newLeague: newLeague.name
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger daily XP processing for user (Dev / Test)
// @route   POST /api/league/process-daily
// @access  Private
const triggerDailyXPProcess = async (req, res, next) => {
  try {
    const { date } = req.body;
    const result = await processDailyXPForUserTransactional(req.user.id, date);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger season reset (Dev / Test)
// @route   POST /api/league/reset-season
// @access  Private
const triggerSeasonReset = async (req, res, next) => {
  try {
    const { year } = req.body;
    const result = await resetSeasonForYear(year);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Dismiss first-time league onboarding welcome modal
// @route   POST /api/league/dismiss-intro
// @access  Private
const dismissLeagueIntro = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    user.hasSeenLeagueIntro = true;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'League welcome modal dismissed',
      hasSeenLeagueIntro: true
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLeagueStatus,
  getLeagueProgress,
  getSeasonInfo,
  getLeagueStats,
  getLeaderboard,
  getTransactions,
  getDailySummaries,
  getLeagueEvents,
  getLeagueHistory,
  manualXPAdjustment,
  triggerDailyXPProcess,
  triggerSeasonReset,
  dismissLeagueIntro
};
