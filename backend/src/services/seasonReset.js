const User = require('../models/User');
const LeagueHistory = require('../models/LeagueHistory');
const Notification = require('../models/Notification');
const { XP_RULE_VERSION } = require('../config/leagueConfig');

/**
 * Executes yearly season reset for users.
 * Archives previous year's progression to LeagueHistory and resets active season.
 * 
 * @param {number} [yearToArchive] Optional year to archive (defaults to previous calendar year)
 * @param {string} [userId] Optional specific user ID to reset (useful for isolated testing)
 * @returns {object} Summary result
 */
const resetSeasonForYear = async (yearToArchive, userId) => {
  const currentCalendarYear = new Date().getFullYear();
  const targetYear = yearToArchive !== undefined ? yearToArchive : (currentCalendarYear - 1);
  const newSeasonYear = targetYear + 1;

  const newSeasonStart = new Date(newSeasonYear, 0, 1);
  const newSeasonEnd = new Date(newSeasonYear, 11, 31, 23, 59, 59);

  const query = { isOnboarded: true };
  if (userId) query._id = userId;

  const users = await User.find(query);
  const results = [];

  for (const user of users) {
    try {
      // 1. Archive current season data to LeagueHistory
      await LeagueHistory.findOneAndUpdate(
        { user: user._id, year: targetYear },
        {
          $set: {
            totalXP: user.currentXP || 0,
            highestXP: user.highestXP || 0,
            highestLeagueId: user.highestLeagueId || 'rookie_1',
            xpRuleVersion: XP_RULE_VERSION,
            seasonStartedAt: user.seasonStartedAt || new Date(targetYear, 0, 1),
            seasonEndedAt: user.seasonEndsAt || new Date(targetYear, 11, 31, 23, 59, 59)
          }
        },
        { upsert: true, new: true }
      );

      // 2. Reset User Active Season Fields
      user.currentXP = 0;
      user.currentLeagueId = 'rookie_1';
      user.highestXP = 0;
      user.highestLeagueId = 'rookie_1';
      user.seasonYear = newSeasonYear;
      user.seasonStartedAt = newSeasonStart;
      user.seasonEndsAt = newSeasonEnd;
      user.lastXPProcessedDate = null;

      await user.save();

      // 3. Send Season Reset Notification
      const notificationKey = `${user._id}-new-season-${newSeasonYear}`;
      await Notification.findOneAndUpdate(
        { uniqueKey: notificationKey },
        {
          user: user._id,
          type: 'general',
          message: `🏆 Welcome to the ${newSeasonYear} Yearly Season! Your XP has been reset to 0 (Rookie I). Time to conquer the leagues!`,
          date: new Date().toISOString().split('T')[0],
          uniqueKey: notificationKey,
          timestamp: new Date()
        },
        { upsert: true }
      );

      results.push({ success: true, userId: user._id });
    } catch (err) {
      console.error(`[Season Reset Error] Failed for user ${user._id}: ${err.message}`);
      results.push({ success: false, userId: user._id, error: err.message });
    }
  }

  return {
    success: true,
    archivedYear: targetYear,
    newSeasonYear,
    totalUsers: users.length,
    resetCount: results.filter(r => r.success).length,
    results
  };
};

module.exports = {
  resetSeasonForYear
};
