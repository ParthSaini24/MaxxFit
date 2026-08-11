const DailyLog = require('../models/DailyLog');
const MealPlan = require('../models/MealPlan');
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const ProgressLog = require('../models/ProgressLog');
const { calculateMetrics } = require('./profileController');

// Helper to format date string as YYYY-MM-DD
const getLocalDateString = (dateObj = new Date()) => {
  const d = new Date(dateObj);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// @desc    Get aggregated real-time dashboard summary
// @route   GET /api/dashboard/summary
// @access  Private
const getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const todayStr = getLocalDateString(new Date());

    // Compute user targets from profile
    const metrics = calculateMetrics(req.user.profile) || {};
    const targets = metrics.targets || { calories: 2000, protein: 120, carbs: 250, fat: 65, fiber: 25 };

    const WaterLog = require('../models/WaterLog');

    // Run parallel database queries for optimal sub-100ms response
    const [
      todayLog,
      recentDailyLogs,
      todayMealPlan,
      userWorkoutPlan,
      recentWorkoutLogs,
      allProgressLogs,
      allWaterLogs
    ] = await Promise.all([
      DailyLog.findOne({ user: userId, date: todayStr }).populate('foods.food'),
      DailyLog.find({ user: userId }).sort({ date: -1 }).limit(7).lean(),
      MealPlan.findOne({ user: userId, date: todayStr }).populate('meals.breakfast.food meals.lunch.food meals.dinner.food meals.snacks.food'),
      WorkoutPlan.findOne({ user: userId }).populate('weekSplit.monday.exercises.exercise weekSplit.tuesday.exercises.exercise weekSplit.wednesday.exercises.exercise weekSplit.thursday.exercises.exercise weekSplit.friday.exercises.exercise weekSplit.saturday.exercises.exercise weekSplit.sunday.exercises.exercise'),
      WorkoutLog.find({ user: userId }).sort({ date: -1 }).limit(30).lean(),
      ProgressLog.find({ user: userId }).sort({ date: 1 }).lean(),
      WaterLog.find({ user: userId }).sort({ date: -1 }).limit(30).lean()
    ]);

    const todayWaterLogs = allWaterLogs.filter(w => w.date === todayStr);

    // --- 1. Nutrition Summary ---
    const consumedCal = todayLog?.totals?.calories || 0;
    const consumedProt = todayLog?.totals?.protein || 0;
    const consumedCarb = todayLog?.totals?.carbs || 0;
    const consumedFat = todayLog?.totals?.fat || 0;
    const consumedFiber = todayLog?.totals?.fiber || 0;
    const waterMl = todayWaterLogs.reduce((sum, l) => sum + (l.amount || 0), 0);

    const nutritionSummary = {
      targets,
      consumed: {
        calories: consumedCal,
        protein: consumedProt,
        carbs: consumedCarb,
        fat: consumedFat,
        fiber: consumedFiber,
        water: waterMl
      },
      remaining: {
        calories: Math.max(0, targets.calories - consumedCal),
        protein: Math.max(0, targets.protein - consumedProt),
        carbs: Math.max(0, targets.carbs - consumedCarb),
        fat: Math.max(0, targets.fat - consumedFat),
        fiber: Math.max(0, targets.fiber - consumedFiber),
        water: Math.max(0, 3000 - waterMl)
      }
    };

    // --- 2. 7-Day Nutrition History ---
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const nutritionHistory = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const dayName = daysOfWeek[d.getDay()];

      const match = recentDailyLogs.find(l => l.date === dateStr);
      const dayWaterLogs = allWaterLogs.filter(w => w.date === dateStr);
      const dayWaterMl = dayWaterLogs.reduce((sum, w) => sum + (w.amount || 0), 0);

      nutritionHistory.push({
        day: dayName,
        date: dateStr,
        calories: match?.totals?.calories || 0,
        protein: match?.totals?.protein || 0,
        carbs: match?.totals?.carbs || 0,
        fat: match?.totals?.fat || 0,
        fiber: match?.totals?.fiber || 0,
        water: dayWaterMl
      });
    }

    // --- 3. Weight Trajectory ---
    const latestLog = allProgressLogs.length > 0 ? allProgressLogs[allProgressLogs.length - 1] : null;
    const prevLog = allProgressLogs.length >= 2 ? allProgressLogs[allProgressLogs.length - 2] : null;
    const currentWeight = latestLog ? latestLog.weight : (req.user.profile?.weight || 0);

    let weightChangeText = 'No recent changes recorded';
    let weightChange = 0;
    if (latestLog && prevLog) {
      weightChange = Number((latestLog.weight - prevLog.weight).toFixed(1));
      weightChangeText = weightChange > 0 ? `+${weightChange} kg` : `${weightChange} kg`;
    }

    const weightHistory = allProgressLogs.slice(-7).map(pl => ({
      day: daysOfWeek[new Date(pl.date).getDay()],
      date: getLocalDateString(pl.date),
      weight: pl.weight
    }));

    // --- 4. Today's Workout & Completion Status ---
    const todayNameLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()];
    const todayWorkout = userWorkoutPlan?.weekSplit?.[todayNameLower] || { type: 'Rest', exercises: [] };
    const hasWorkout = todayWorkout.type !== 'Rest' && todayWorkout.exercises?.length > 0;

    const todayWorkoutLog = recentWorkoutLogs.find(wl => getLocalDateString(wl.date) === todayStr);
    const isWorkoutCompleted = !!todayWorkoutLog;

    const workoutDetails = {
      type: todayWorkout.type,
      exerciseCount: todayWorkout.exercises?.length || 0,
      hasWorkout,
      isCompleted: isWorkoutCompleted,
      targetMuscles: todayWorkout.type === 'Rest' ? 'Recovery' : todayWorkout.type,
      estimatedDuration: Math.max(20, (todayWorkout.exercises?.length || 0) * 8)
    };

    // --- 5. Workout Streak & Consistency ---
    let currentStreak = 0;
    let longestStreak = 0;
    const workoutDatesSet = new Set(recentWorkoutLogs.map(wl => getLocalDateString(wl.date)));

    let checkDate = new Date();
    while (workoutDatesSet.has(getLocalDateString(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
    longestStreak = Math.max(currentStreak, workoutDatesSet.size);

    // --- 6. Journey Timeline ---
    const foodsLoggedNames = (todayLog?.foods || []).map(f => (f.food?.name || f.name || '').toLowerCase());
    const isBreakfastLogged = foodsLoggedNames.length > 0;
    const isLunchLogged = consumedCal >= 700;
    const isSnacksLogged = consumedCal >= 1200;
    const isDinnerLogged = consumedCal >= 1600;

    const timeline = [
      { id: 'bf', title: 'Breakfast Logged', status: isBreakfastLogged ? 'completed' : 'pending', time: 'Morning' },
      { id: 'lunch', title: 'Lunch Logged', status: isLunchLogged ? 'completed' : 'pending', time: 'Midday' },
      { id: 'workout', title: 'Workout Session', status: isWorkoutCompleted ? 'completed' : (hasWorkout ? 'pending' : 'rest'), time: 'Afternoon' },
      { id: 'dinner', title: 'Dinner Logged', status: isDinnerLogged ? 'completed' : 'pending', time: 'Evening' }
    ];

    // --- 7. Dynamic Achievements (1 Starter Badge + Long-Term Milestone Badges) ---
    const totalMealLogsCount = (recentDailyLogs || []).filter(l => l.foods?.length > 0).length;
    const totalWorkoutLogsCount = (recentWorkoutLogs || []).length;

    const waterByDate = {};
    (allWaterLogs || []).forEach(w => {
      if (!waterByDate[w.date]) waterByDate[w.date] = 0;
      waterByDate[w.date] += (w.amount || 0);
    });
    const waterGoalDaysCount = Object.values(waterByDate).filter(amt => amt >= 3000).length;

    const achievements = [
      // SINGLE STARTER BADGE
      {
        id: 'first_step',
        title: 'First Step',
        desc: 'Log your first meal entry to kickstart your journey',
        icon: '🏆',
        unlocked: totalMealLogsCount >= 1,
        progressCurrent: Math.min(1, totalMealLogsCount),
        progressTarget: 1,
        howToGet: 'Go to the Calorie Tracker or Meal Plan page and log at least 1 food item.',
        actionPath: '/calculator'
      },
      // LONG TERM BADGES
      {
        id: 'streak_7',
        title: '7-Day Streak',
        desc: 'Maintain a 7-day continuous active logging streak',
        icon: '🔥',
        unlocked: currentStreak >= 7,
        progressCurrent: Math.min(7, currentStreak),
        progressTarget: 7,
        howToGet: 'Log your meals or workouts consistently for 7 days in a row.',
        actionPath: '/workout-plan'
      },
      {
        id: 'streak_14',
        title: '14-Day Streak',
        desc: 'Maintain a 14-day continuous logging streak',
        icon: '👑',
        unlocked: currentStreak >= 14,
        progressCurrent: Math.min(14, currentStreak),
        progressTarget: 14,
        howToGet: 'Log your meals or workouts consistently for 14 days in a row.',
        actionPath: '/workout-plan'
      },
      {
        id: 'streak_30',
        title: '30-Day Streak',
        desc: 'Maintain a 30-day continuous logging streak',
        icon: '⚡',
        unlocked: currentStreak >= 30,
        progressCurrent: Math.min(30, currentStreak),
        progressTarget: 30,
        howToGet: 'Achieve a full month (30 days) of continuous daily logging.',
        actionPath: '/workout-plan'
      },
      {
        id: 'workout_10',
        title: 'Iron Will',
        desc: 'Complete and record 10 total workout sessions',
        icon: '🏋️',
        unlocked: totalWorkoutLogsCount >= 10,
        progressCurrent: Math.min(10, totalWorkoutLogsCount),
        progressTarget: 10,
        howToGet: 'Perform and complete 10 total workout sessions in your workout plan.',
        actionPath: '/workout-plan'
      },
      {
        id: 'master_athlete',
        title: 'Master Athlete',
        desc: 'Complete and record 25 total workout sessions',
        icon: '🏅',
        unlocked: totalWorkoutLogsCount >= 25,
        progressCurrent: Math.min(25, totalWorkoutLogsCount),
        progressTarget: 25,
        howToGet: 'Build long-term training consistency by finishing 25 workout sessions.',
        actionPath: '/workout-plan'
      },
      {
        id: 'workout_50',
        title: 'Century Club',
        desc: 'Achieve the milestone of 50 total workouts finished',
        icon: '💯',
        unlocked: totalWorkoutLogsCount >= 50,
        progressCurrent: Math.min(50, totalWorkoutLogsCount),
        progressTarget: 50,
        howToGet: 'Log 50 completed workout sessions in MaxxFit.',
        actionPath: '/workout-plan'
      },
      {
        id: 'nutrition_15',
        title: 'Nutrition Veteran',
        desc: 'Log your daily meals across 15 total days',
        icon: '🥗',
        unlocked: totalMealLogsCount >= 15,
        progressCurrent: Math.min(15, totalMealLogsCount),
        progressTarget: 15,
        howToGet: 'Track and log your nutrition for at least 15 separate days.',
        actionPath: '/calculator'
      },
      {
        id: 'hydration_10',
        title: 'Hydration Titan',
        desc: 'Hit your 3.0L daily water goal for 10 total days',
        icon: '💧',
        unlocked: waterGoalDaysCount >= 10,
        progressCurrent: Math.min(10, waterGoalDaysCount),
        progressTarget: 10,
        howToGet: 'Record 3000ml (3.0L) of water intake for 10 individual days.',
        actionPath: '/water'
      }
    ];

    // --- 8. Dynamic AI Coach Insights ---
    let aiInsightText = "Great start today! Stay consistent with your macro targets and stay hydrated.";
    if (consumedProt < targets.protein) {
      const remaining = targets.protein - consumedProt;
      aiInsightText = `You are only ${remaining}g away from hitting today's protein target! Try adding paneer, eggs, or a protein shake.`;
    } else if (consumedCal > targets.calories) {
      const excess = consumedCal - targets.calories;
      aiInsightText = `You've exceeded today's calorie goal by ${excess} kcal. Consider an active walk or lighter evening snack.`;
    } else if (isWorkoutCompleted) {
      aiInsightText = `Great job finishing today's ${todayWorkout.type} session! Prioritize post-workout protein and rest.`;
    } else if (waterMl < 3000) {
      const remWater = 3000 - waterMl;
      aiInsightText = `Drink another ${remWater} ml of water to hit your daily hydration goal.`;
    }

    // --- 9. Muscle Recovery Status ---
    let chestTrained = false;
    let legsTrained = false;
    let shouldersTrained = false;
    let backTrained = false;

    // Check workout logs from the last 3 days for recovery window
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    recentWorkoutLogs.forEach(wl => {
      const logDate = new Date(wl.date);
      if (logDate >= threeDaysAgo) {
        const typeStr = (wl.workoutType || '').toLowerCase();

        // 1. Match by overall Workout Type
        if (typeStr.includes('leg') || typeStr.includes('lower body') || typeStr.includes('quad') || typeStr.includes('hamstring') || typeStr.includes('full body')) {
          legsTrained = true;
        }
        if (typeStr.includes('chest') || typeStr.includes('push') || typeStr.includes('full body')) {
          chestTrained = true;
        }
        if (typeStr.includes('shoulder') || typeStr.includes('push') || typeStr.includes('full body')) {
          shouldersTrained = true;
        }
        if (typeStr.includes('back') || typeStr.includes('pull') || typeStr.includes('full body')) {
          backTrained = true;
        }

        // 2. Match by individual exercise details for complete precision
        if (Array.isArray(wl.exercises)) {
          wl.exercises.forEach(ex => {
            const mg = (ex.muscleGroup || '').toLowerCase();
            const exName = (ex.name || '').toLowerCase();

            if (
              mg.includes('leg') || mg.includes('quad') || mg.includes('hamstring') || mg.includes('calf') || mg.includes('glute') ||
              exName.includes('squat') || exName.includes('lunge') || exName.includes('leg press') || exName.includes('leg extension') || exName.includes('leg curl')
            ) {
              legsTrained = true;
            }
            if (
              mg.includes('chest') || mg.includes('pec') ||
              exName.includes('bench press') || exName.includes('chest press') || exName.includes('pushup') || exName.includes('fly')
            ) {
              chestTrained = true;
            }
            if (
              mg.includes('shoulder') || mg.includes('delt') ||
              exName.includes('overhead press') || exName.includes('lateral raise') || exName.includes('military press') || exName.includes('shoulder press')
            ) {
              shouldersTrained = true;
            }
            if (
              mg.includes('back') || mg.includes('lat') || mg.includes('trap') ||
              exName.includes('pullup') || exName.includes('lat pulldown') || exName.includes('row') || exName.includes('deadlift')
            ) {
              backTrained = true;
            }
          });
        }
      }
    });

    const muscleRecovery = [
      { group: 'Chest', status: chestTrained ? 'Recovering' : 'Ready' },
      { group: 'Legs', status: legsTrained ? 'Recovering' : 'Ready' },
      { group: 'Shoulders', status: shouldersTrained ? 'Recovering' : 'Ready' },
      { group: 'Back', status: backTrained ? 'Recovering' : 'Ready' }
    ];

    // --- 10. Personal Bests ---
    const peakProtein = Math.max(consumedProt, ...recentDailyLogs.map(l => l.totals?.protein || 0));

    const personalBests = {
      longestStreak: `${longestStreak} Days`,
      peakProtein: `${peakProtein} g`,
      totalWorkouts: `${totalWorkoutLogsCount} Sessions`,
      currentWeight: currentWeight ? `${currentWeight} kg` : '---'
    };

    res.status(200).json({
      success: true,
      data: {
        nutritionSummary,
        nutritionHistory,
        weightTrajectory: {
          currentWeight,
          weightChange,
          weightChangeText,
          weightHistory
        },
        workoutDetails,
        streak: {
          current: currentStreak,
          longest: longestStreak
        },
        timeline,
        achievements,
        aiInsightText,
        muscleRecovery,
        personalBests
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardSummary
};
