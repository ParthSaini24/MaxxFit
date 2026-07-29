const { XP_RULES, MAX_DAILY_EARNED_XP } = require('../config/leagueConfig');

/**
 * Calculates daily XP rewards, deductions, and total net XP.
 * Pure logic function completely independent of database and routes.
 * 
 * @param {object} activity
 * @param {boolean} activity.workoutCompleted
 * @param {boolean} activity.caloriesGoalCompleted
 * @param {boolean} activity.waterGoalCompleted
 * @param {boolean} activity.sleepGoalCompleted
 * @param {number} activity.currentStreak
 * @returns {object} Breakdown object with totalXP, rewards, deductions, streakBonus
 */
const calculateDailyXP = (activity = {}) => {
  const {
    workoutCompleted = false,
    caloriesGoalCompleted = false,
    waterGoalCompleted = false,
    sleepGoalCompleted = false,
    currentStreak = 0
  } = activity;

  // 1. Calculate Rewards
  const rewards = {
    workout: workoutCompleted ? XP_RULES.REWARDS.WORKOUT : 0,
    calories: caloriesGoalCompleted ? XP_RULES.REWARDS.CALORIES : 0,
    water: waterGoalCompleted ? XP_RULES.REWARDS.WATER : 0,
    sleep: sleepGoalCompleted ? XP_RULES.REWARDS.SLEEP : 0
  };

  const streakBonus = (currentStreak >= 30) ? XP_RULES.REWARDS.STREAK_30 : 0;

  const rawPositiveRewards = rewards.workout + rewards.calories + rewards.water + rewards.sleep + streakBonus;
  
  // Apply daily XP cap
  const earnedRewards = Math.min(MAX_DAILY_EARNED_XP, rawPositiveRewards);
  const isCapReached = rawPositiveRewards > MAX_DAILY_EARNED_XP;

  // 2. Calculate Deductions
  const deductions = {
    workout: !workoutCompleted ? XP_RULES.PENALTIES.WORKOUT : 0,
    calories: !caloriesGoalCompleted ? XP_RULES.PENALTIES.CALORIES : 0,
    water: !waterGoalCompleted ? XP_RULES.PENALTIES.WATER : 0
  };

  const sumDeductions = deductions.workout + deductions.calories + deductions.water;

  // 3. Net Daily XP
  const totalXP = earnedRewards + sumDeductions;

  return {
    totalXP,
    earnedRewards,
    isCapReached,
    rewards,
    deductions,
    streakBonus
  };
};

module.exports = {
  calculateDailyXP
};
