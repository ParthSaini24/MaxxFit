const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const DailyXP = require('../models/DailyXP');
const XPTransaction = require('../models/XPTransaction');
const LeagueEvent = require('../models/LeagueEvent');
const LifetimeStats = require('../models/LifetimeStats');
const LeagueHistory = require('../models/LeagueHistory');

const {
  XP_RULE_VERSION,
  MAX_DAILY_EARNED_XP,
  LEAGUES,
  getLeagueByXP,
  getLeagueById,
  calculateStars,
  getFormattedLeagueTitle,
  getNextLeague,
  getRemainingXP,
  compareLeagues
} = require('../config/leagueConfig');

const { calculateDailyXP } = require('../services/xpEngine');
const { processDailyXPForUser, processDailyXPForAllUsers } = require('../services/dailyXpProcessor');
const { resetSeasonForYear } = require('../services/seasonReset');
const { getDatesBetween } = require('../services/downtimeRecovery');

const runTests = async () => {
  console.log('===============================================================');
  console.log('🏆 STARTING MAXXFIT LEAGUE & XP FOUNDATION SYSTEM TEST SUITE');
  console.log('===============================================================\n');

  let passedCount = 0;
  let failedCount = 0;

  const assert = (condition, testName) => {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passedCount++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failedCount++;
    }
  };

  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/maxxfit';
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB Connected.');

    // Clean up test database records
    const testEmail = 'league_test_user@maxxfit.com';
    await User.deleteMany({ email: testEmail });
    
    // Create Test User
    const testUser = await User.create({
      email: testEmail,
      password: 'password123',
      isOnboarded: true,
      profile: {
        name: 'Test Athlete',
        waterGoal: 3000,
        sleepGoal: 8
      }
    });

    await DailyXP.deleteMany({ user: testUser._id });
    await XPTransaction.deleteMany({ user: testUser._id });
    await LeagueEvent.deleteMany({ user: testUser._id });
    await LifetimeStats.deleteMany({ user: testUser._id });
    await LeagueHistory.deleteMany({ user: testUser._id });

    console.log('\n--- 1. XP Engine Pure Logic & Daily Cap Tests ---');
    {
      const fullSuccess = calculateDailyXP({
        workoutCompleted: true,
        caloriesGoalCompleted: true,
        waterGoalCompleted: true,
        sleepGoalCompleted: true,
        currentStreak: 35
      });

      assert(fullSuccess.earnedRewards === MAX_DAILY_EARNED_XP, `Daily earned rewards capped at ${MAX_DAILY_EARNED_XP}`);
      assert(fullSuccess.rewards.workout === 20, 'Workout reward is +20 XP');
      assert(fullSuccess.rewards.calories === 20, 'Calories reward is +20 XP');
      assert(fullSuccess.rewards.water === 10, 'Water reward is +10 XP');
      assert(fullSuccess.rewards.sleep === 2, 'Sleep reward is +2 XP');
      assert(fullSuccess.streakBonus === 50, '30+ day streak bonus is +50 XP');

      const allMissed = calculateDailyXP({
        workoutCompleted: false,
        caloriesGoalCompleted: false,
        waterGoalCompleted: false,
        sleepGoalCompleted: false,
        currentStreak: 0
      });

      assert(allMissed.totalXP === -35, 'All missed goals result in -35 net XP (-15 workout, -15 calories, -5 water)');
      assert(allMissed.deductions.workout === -15, 'Workout deduction is -15 XP');
      assert(allMissed.deductions.calories === -15, 'Calories deduction is -15 XP');
      assert(allMissed.deductions.water === -5, 'Water deduction is -5 XP');
    }

    console.log('\n--- 2. Rich League Metadata & Threshold Tests ---');
    {
      assert(LEAGUES.length === 23, 'Configured with 23 unique league tiers');
      
      const r1 = getLeagueByXP(0);
      assert(r1.id === 'rookie_1' && r1.name === 'Rookie I', '0 XP maps to Rookie I (rookie_1)');

      const r2 = getLeagueByXP(150);
      assert(r2.id === 'rookie_2' && r2.name === 'Rookie II', '150 XP maps to Rookie II (rookie_2)');

      const w1 = getLeagueByXP(1400);
      assert(w1.id === 'warrior_1' && w1.name === 'Warrior I', '1400 XP maps to Warrior I (warrior_1)');

      const titan4 = getLeagueByXP(4700);
      assert(titan4.id === 'titan_4' && titan4.name === 'Titan IV', '4700 XP maps to Titan IV (titan_4)');

      const legend = getLeagueByXP(8000);
      assert(legend.id === 'legend' && legend.name === 'Legend', '8000 XP maps to Legend (legend)');

      const maxxfit = getLeagueByXP(9250);
      assert(maxxfit.id === 'maxxfit_legend' && maxxfit.name === 'MaxxFit Legend', '9250 XP maps to MaxxFit Legend');
    }

    console.log('\n--- 3. MaxxFit Legend Dynamic Star Calculation Tests ---');
    {
      assert(calculateStars(8999) === 0, '8999 XP has 0 stars');
      assert(calculateStars(9000) === 0, '9000 XP has 0 stars (Base MaxxFit Legend)');
      assert(calculateStars(9100) === 1, '9100 XP has 1 star (⭐ MaxxFit Legend)');
      assert(calculateStars(9500) === 5, '9500 XP has 5 stars (⭐⭐⭐⭐⭐ MaxxFit Legend)');
      assert(calculateStars(10000) === 10, '10000 XP has 10 stars (10x ⭐)');
      assert(getFormattedLeagueTitle(9300) === 'MaxxFit Legend ⭐x3', '9300 XP formats title as "MaxxFit Legend ⭐x3"');
    }

    console.log('\n--- 4. Next League & Remaining XP Calculation Tests ---');
    {
      const nextR1 = getNextLeague(50);
      assert(nextR1.id === 'rookie_2', 'Next league after Rookie I is Rookie II');
      assert(getRemainingXP(50) === 51, 'From 50 XP to Rookie II (min 101) requires 51 remaining XP');

      const nextMax = getNextLeague(9500);
      assert(nextMax === null, 'Top league (MaxxFit Legend) has no next league');
      assert(getRemainingXP(9500) === 0, 'Remaining XP for top league is 0');
    }

    console.log('\n--- 5. XP Floor (Never Negative) & Controlled Demotion Tests ---');
    {
      testUser.currentXP = 105;
      testUser.currentLeagueId = 'rookie_2';
      await testUser.save();

      // Process day with all goals missed (-35 XP)
      const res = await processDailyXPForUser(testUser._id, '2026-07-20');
      
      assert(res.newXP === 70, '105 XP minus 35 XP = 70 XP');
      assert(res.newLeague === 'Rookie I', 'User demoted from Rookie II to Rookie I');
      assert(res.isDemotion === true, 'isDemotion flagged as true');

      const demotionEvent = await LeagueEvent.findOne({ user: testUser._id, type: 'demotion' });
      assert(demotionEvent && demotionEvent.oldLeagueId === 'rookie_2' && demotionEvent.newLeagueId === 'rookie_1', 'LeagueEvent recorded demotion from rookie_2 to rookie_1');

      // Test XP Floor at 0
      testUser.currentXP = 10;
      await testUser.save();
      const floorRes = await processDailyXPForUser(testUser._id, '2026-07-21');
      assert(floorRes.newXP === 0, '10 XP minus 35 XP floors at 0 XP (never negative)');
    }

    console.log('\n--- 6. Safe Recalculation (Delta Engine) & Transaction Audit Trail Tests ---');
    {
      // Reset user to 0 XP
      testUser.currentXP = 0;
      testUser.currentLeagueId = 'rookie_1';
      await testUser.save();

      // First run for date 2026-07-22 (0 rewards, -35 penalties) -> net -35 -> 0 XP
      await processDailyXPForUser(testUser._id, '2026-07-22');

      const daily1 = await DailyXP.findOne({ user: testUser._id, date: '2026-07-22' });
      assert(daily1 && daily1.totalXP === -35, 'DailyXP recorded initial totalXP = -35');

      // Now suppose user completed workout log on 2026-07-22 and reprocessed day
      const WorkoutLog = require('../models/WorkoutLog');
      await WorkoutLog.create({
        user: testUser._id,
        date: new Date('2026-07-22T10:00:00.000Z'),
        workoutType: 'Push Day',
        dayOfWeek: 'Wednesday',
        exercises: [{ name: 'Bench Press', sets: 3, reps: '10' }]
      });

      const recalcRes = await processDailyXPForUser(testUser._id, '2026-07-22');
      // New calculation: Workout +20, Calories -15, Water -5 = 0 XP
      // Old totalXP = -35. Delta = 0 - (-35) = +35 XP!

      assert(recalcRes.deltaXP === 35, 'Delta engine calculated deltaXP = +35 for updated log');

      const dailyDocs = await DailyXP.find({ user: testUser._id, date: '2026-07-22' });
      assert(dailyDocs.length === 1, 'DailyXP unique constraint maintained (exactly 1 document per user per date)');
      assert(dailyDocs[0].totalXP === 0, 'DailyXP updated totalXP to 0');

      const txns = await XPTransaction.find({ user: testUser._id, date: '2026-07-22' });
      assert(txns.length > 0, 'XPTransaction records written for updated calculation');
      assert(txns.some(t => t.type === 'workout' && t.xpChange === 20), 'XPTransaction includes +20 workout reward');
    }

    console.log('\n--- 7. Promotion Event & Milestone Test ---');
    {
      await DailyXP.deleteMany({ user: testUser._id });
      await XPTransaction.deleteMany({ user: testUser._id });
      await User.findByIdAndUpdate(testUser._id, { currentXP: 90, currentLeagueId: 'rookie_1' });

      // Create logs for 2026-07-23 to earn +52 XP (Workout +20, Calories +20, Water +10, Sleep +2)
      const WorkoutLog = require('../models/WorkoutLog');
      const DailyLog = require('../models/DailyLog');
      const WaterLog = require('../models/WaterLog');
      const SleepLog = require('../models/SleepLog');

      await WorkoutLog.create({
        user: testUser._id,
        date: new Date('2026-07-23T10:00:00.000Z'),
        workoutType: 'Pull Day',
        dayOfWeek: 'Thursday',
        exercises: [{ name: 'Pullups', sets: 3, reps: '10' }]
      });

      await DailyLog.create({
        user: testUser._id,
        date: '2026-07-23',
        foods: [],
        goals: { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 },
        totals: { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 }
      });

      await WaterLog.create({
        user: testUser._id,
        date: '2026-07-23',
        amount: 4000
      });

      await SleepLog.create({
        user: testUser._id,
        date: '2026-07-23',
        hoursSlept: 8
      });

      // Award +52 XP -> New XP = 142 XP -> Rookie II
      const res = await processDailyXPForUser(testUser._id, '2026-07-23');

      assert(res.newXP === 142, '90 XP + 52 XP = 142 XP');
      assert(res.newLeague === 'Rookie II', 'User promoted from Rookie I to Rookie II');
      assert(res.isPromotion === true, 'isPromotion flagged as true');

      const promoEvent = await LeagueEvent.findOne({ user: testUser._id, type: 'promotion', newLeagueId: 'rookie_2' });
      assert(promoEvent !== null, 'LeagueEvent recorded promotion to rookie_2');
    }

    console.log('\n--- 8. Downtime Catch-Up & Date Math Tests ---');
    {
      const missed = getDatesBetween('2026-07-20', '2026-07-23');
      assert(missed.length === 3 && missed[0] === '2026-07-21' && missed[2] === '2026-07-23', 'getDatesBetween correctly identifies missing intermediate dates');
    }

    console.log('\n--- 9. Concurrency Processing Lock Test ---');
    {
      // Trigger twice concurrently for same target date
      const p1 = processDailyXPForAllUsers('2026-07-24');
      const p2 = processDailyXPForAllUsers('2026-07-24');

      const [r1, r2] = await Promise.all([p1, p2]);

      const lockedRes = (r1.success === false ? r1 : r2);
      assert(lockedRes.success === false && lockedRes.reason.includes('Processing lock active'), 'Concurrency lock aborts duplicate execution on same processing date');
    }

    console.log('\n--- 10. Yearly Season Reset & League History Archive Test ---');
    {
      testUser.currentXP = 1450;
      testUser.currentLeagueId = 'warrior_1';
      testUser.highestXP = 1450;
      testUser.highestLeagueId = 'warrior_1';
      await testUser.save();

      const currentYear = new Date().getFullYear();
      const resetRes = await resetSeasonForYear(currentYear, testUser._id);

      assert(resetRes.success === true, 'Season reset executed successfully');

      const updatedUser = await User.findById(testUser._id);
      assert(updatedUser.currentXP === 0, 'User currentXP reset to 0');
      assert(updatedUser.currentLeagueId === 'rookie_1', 'User currentLeagueId reset to rookie_1');
      assert(updatedUser.highestXP === 0, 'User highestXP reset to 0');

      const history = await LeagueHistory.findOne({ user: testUser._id, year: currentYear });
      assert(history && history.totalXP === 1450 && history.highestLeagueId === 'warrior_1', 'LeagueHistory permanently archived completed season statistics');
    }

    console.log('\n--- 11. LifetimeStats Collection Test ---');
    {
      const stats = await LifetimeStats.findOne({ user: testUser._id });
      assert(stats !== null, 'LifetimeStats collection exists and updated');
      assert(stats.totalDaysTracked > 0, 'LifetimeStats tracks total active days');
    }

    console.log('\n===============================================================');
    console.log(`🏆 TEST SUITE SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log('===============================================================\n');

    // Clean up test user
    await User.deleteMany({ email: testEmail });
    await DailyXP.deleteMany({ user: testUser._id });
    await XPTransaction.deleteMany({ user: testUser._id });
    await LeagueEvent.deleteMany({ user: testUser._id });
    await LifetimeStats.deleteMany({ user: testUser._id });
    await LeagueHistory.deleteMany({ user: testUser._id });

    process.exit(failedCount > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution exception:', err);
    process.exit(1);
  }
};

runTests();
