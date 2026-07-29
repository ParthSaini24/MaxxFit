const User = require('../models/User');
const { processDailyXPForAllUsers, getYesterdayDateString, formatDateStr } = require('./dailyXpProcessor');
const { resetSeasonForYear } = require('./seasonReset');

/**
 * Returns array of date strings (YYYY-MM-DD) between startDate (exclusive) and endDate (inclusive)
 */
const getDatesBetween = (startDateStr, endDateStr) => {
  const dates = [];
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T00:00:00');

  const curr = new Date(start);
  curr.setDate(curr.getDate() + 1); // Exclusive of start date

  while (curr <= end) {
    dates.push(formatDateStr(curr));
    curr.setDate(curr.getDate() + 1);
  }

  return dates;
};

/**
 * Downtime catch-up recovery service.
 * Executed on server startup to check for missed dates and pending season resets.
 */
const checkAndRecoverMissedDays = async () => {
  try {
    console.log('[Downtime Recovery] Checking for missed processing days and season resets...');

    const yesterdayStr = getYesterdayDateString();
    const currentYear = new Date().getFullYear();

    // 1. Check for pending season reset
    const usersWithOldSeason = await User.find({ seasonYear: { $lt: currentYear } });
    if (usersWithOldSeason.length > 0) {
      console.log(`[Downtime Recovery] Found ${usersWithOldSeason.length} users with outdated season. Running season reset...`);
      await resetSeasonForYear(currentYear - 1);
    }

    // 2. Find earliest lastXPProcessedDate among all users to detect missed processing days
    const users = await User.find({ isOnboarded: true }).select('lastXPProcessedDate createdAt');
    if (!users || users.length === 0) {
      console.log('[Downtime Recovery] No onboarded users found. Catch-up complete.');
      return { success: true, processedDates: [] };
    }

    let minProcessedDateStr = yesterdayStr;

    users.forEach(u => {
      let uDate = u.lastXPProcessedDate;
      if (!uDate && u.createdAt) {
        uDate = formatDateStr(u.createdAt);
      }
      if (uDate && uDate < minProcessedDateStr) {
        minProcessedDateStr = uDate;
      }
    });

    if (minProcessedDateStr < yesterdayStr) {
      const missedDates = getDatesBetween(minProcessedDateStr, yesterdayStr);
      console.log(`[Downtime Recovery] Detected ${missedDates.length} missed processing date(s):`, missedDates);

      for (const dStr of missedDates) {
        console.log(`[Downtime Recovery] Sequential catch-up processing for date: ${dStr}`);
        await processDailyXPForAllUsers(dStr);
      }
    } else {
      console.log('[Downtime Recovery] All daily XP processing is up to date.');
    }

    return { success: true };
  } catch (err) {
    console.error('[Downtime Recovery Error]', err);
    return { success: false, error: err.message };
  }
};

module.exports = {
  checkAndRecoverMissedDays,
  getDatesBetween
};
