const { processDailyXPForAllUsers, getYesterdayDateString } = require('./dailyXpProcessor');
const { resetSeasonForYear } = require('./seasonReset');
const { checkAndRecoverMissedDays } = require('./downtimeRecovery');

let schedulerInterval = null;

/**
 * Checks time and executes scheduled jobs:
 * - Post-midnight XP processor (runs at 00:05 AM)
 * - January 1st season reset (runs at 00:00 AM on Jan 1)
 */
const checkAndExecuteScheduledJobs = async () => {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();

  // 1. Check for January 1 Season Reset (00:00 AM)
  if (now.getMonth() === 0 && now.getDate() === 1 && hours === 0 && minutes === 0) {
    const previousYear = now.getFullYear() - 1;
    console.log(`[Scheduler] New Year detected! Initiating yearly season reset for ${previousYear}...`);
    await resetSeasonForYear(previousYear);
  }

  // 2. Daily XP processing shortly after midnight (00:05 AM)
  if (hours === 0 && minutes === 5) {
    const yesterdayStr = getYesterdayDateString();
    console.log(`[Scheduler] Midnight scheduled trigger! Executing daily XP processor for date ${yesterdayStr}...`);
    await processDailyXPForAllUsers(yesterdayStr);
  }
};

/**
 * Starts the scheduler loop and runs downtime catch-up on server boot.
 */
const startScheduler = async () => {
  console.log('[Scheduler] Initializing MaxxFit League & XP Scheduler...');
  
  // Run downtime catch-up recovery immediately on startup
  await checkAndRecoverMissedDays();

  // Run periodic ticker every 60 seconds to check scheduled job times
  if (!schedulerInterval) {
    schedulerInterval = setInterval(() => {
      checkAndExecuteScheduledJobs().catch(err => {
        console.error('[Scheduler Execution Error]', err);
      });
    }, 60000);
  }
};

/**
 * Stops the scheduler loop
 */
const stopScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log('[Scheduler] Scheduler stopped.');
  }
};

module.exports = {
  startScheduler,
  stopScheduler,
  runDailyXpProcessor: processDailyXPForAllUsers,
  runSeasonReset: resetSeasonForYear,
  runCatchUpRecovery: checkAndRecoverMissedDays
};
