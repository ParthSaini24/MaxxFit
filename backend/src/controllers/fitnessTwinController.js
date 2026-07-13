const FitnessTwinSnapshot = require('../models/FitnessTwinSnapshot');
const User = require('../models/User');
const ProgressLog = require('../models/ProgressLog');
const DailyLog = require('../models/DailyLog');
const WaterLog = require('../models/WaterLog');
const SleepLog = require('../models/SleepLog');
const WorkoutLog = require('../models/WorkoutLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// Projection calculations via linear regression
const getWeightProjection = async (userId, targetWeight) => {
  const logs = await ProgressLog.find({ user: userId }).sort({ date: 1 });
  if (logs.length < 3) {
    return { label: "Not enough data yet", weeklyRate: 0 };
  }

  const firstLogDate = new Date(logs[0].date);
  const lastLogDate = new Date(logs[logs.length - 1].date);
  const daysDiff = (lastLogDate - firstLogDate) / (1000 * 60 * 60 * 24);

  if (daysDiff < 14) {
    return { label: "Not enough data yet", weeklyRate: 0 };
  }

  // Linear Regression (x = days since start, y = weight)
  const N = logs.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  
  logs.forEach(log => {
    const x = (new Date(log.date) - firstLogDate) / (1000 * 60 * 60 * 24);
    const y = log.weight;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  });

  const denominator = (N * sumXX) - (sumX * sumX);
  const m = denominator === 0 ? 0 : ((N * sumXY) - (sumX * sumY)) / denominator; // kg per day
  const currentWeight = logs[logs.length - 1].weight;
  
  const weeklyRate = m * 7; // kg per week

  if (Math.abs(currentWeight - targetWeight) <= 0.2) {
    return { label: getLocalDateString(new Date()), weeklyRate };
  }

  // Weight Loss goal
  if (targetWeight < currentWeight) {
    if (m >= 0) {
      return { label: "Trajectory not aligned with goal", weeklyRate };
    }
    const daysNeeded = (targetWeight - currentWeight) / m;
    const projectedDate = new Date();
    projectedDate.setDate(projectedDate.getDate() + Math.ceil(daysNeeded));
    return { label: getLocalDateString(projectedDate), weeklyRate };
  } 
  // Weight Gain goal
  else {
    if (m <= 0) {
      return { label: "Trajectory not aligned with goal", weeklyRate };
    }
    const daysNeeded = (targetWeight - currentWeight) / m;
    const projectedDate = new Date();
    projectedDate.setDate(projectedDate.getDate() + Math.ceil(daysNeeded));
    return { label: getLocalDateString(projectedDate), weeklyRate };
  }
};

// Plateau detection
const detectPlateau = async (userId, targetWeight, currentWeight) => {
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const logs = await ProgressLog.find({ user: userId, date: { $gte: twoWeeksAgo } }).sort({ date: 1 });
  if (logs.length < 3) return false;

  const weights = logs.map(l => l.weight);
  const maxWeight = Math.max(...weights);
  const minWeight = Math.min(...weights);

  // Stalled within 0.5kg range
  if ((maxWeight - minWeight) <= 0.5) {
    // Check calorie adherence
    const dailyLogs = await DailyLog.find({ user: userId, date: { $gte: getLocalDateString(twoWeeksAgo) } });
    if (dailyLogs.length < 4) return false;

    let totalActual = 0, totalGoal = 0;
    dailyLogs.forEach(l => {
      totalActual += l.totals.calories;
      totalGoal += l.goals.calories;
    });

    const avgActual = totalActual / dailyLogs.length;
    const avgGoal = totalGoal / dailyLogs.length;

    if (targetWeight < currentWeight) {
      // In a deficit (actual <= 1.05 * goal)
      return avgActual <= (avgGoal * 1.05);
    } else {
      // In a surplus (actual >= 0.95 * goal)
      return avgActual >= (avgGoal * 0.95);
    }
  }

  return false;
};

// Health score calculations
const getWeeklyHealthMetrics = async (userId, userProfile) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const startDateStr = getLocalDateString(sevenDaysAgo);

  const [dailyLogs, workoutPlan, workoutLogs, waterLogs, sleepLogs] = await Promise.all([
    DailyLog.find({ user: userId, date: { $gte: startDateStr } }),
    WorkoutPlan.findOne({ user: userId }),
    WorkoutLog.find({ user: userId, date: { $gte: sevenDaysAgo } }),
    WaterLog.find({ user: userId, date: { $gte: startDateStr } }),
    SleepLog.find({ user: userId, date: { $gte: startDateStr } })
  ]);

  // 1. Calories Adherence (30% weight)
  let calorieCompliantDays = 0;
  dailyLogs.forEach(log => {
    if (log.totals.calories > 0 && log.totals.calories <= log.goals.calories) {
      calorieCompliantDays++;
    }
  });
  const calorieScore = (calorieCompliantDays / 7) * 100;

  // 2. Workout Adherence (30% weight)
  let scheduledWorkouts = 3; // Default fallback
  if (workoutPlan && workoutPlan.weekSplit) {
    scheduledWorkouts = Object.values(workoutPlan.weekSplit).filter(w => w.type !== 'Rest').length;
  }
  if (scheduledWorkouts === 0) scheduledWorkouts = 3;
  const completedWorkouts = workoutLogs.length;
  const workoutScore = Math.min((completedWorkouts / scheduledWorkouts) * 100, 100);

  // 3. Water Adherence (20% weight)
  const waterTarget = userProfile.waterGoal || 3000;
  const waterMap = {};
  waterLogs.forEach(w => {
    waterMap[w.date] = (waterMap[w.date] || 0) + w.amount;
  });
  let waterSum = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dStr = getLocalDateString(d);
    const dailyAmt = waterMap[dStr] || 0;
    waterSum += Math.min(dailyAmt / waterTarget, 1.0);
  }
  const waterScore = (waterSum / 7) * 100;

  // 4. Sleep Adherence (20% weight)
  const sleepTarget = userProfile.sleepGoal || 8;
  const sleepMap = {};
  sleepLogs.forEach(s => {
    sleepMap[s.date] = (sleepMap[s.date] || 0) + s.hoursSlept;
  });
  let sleepSum = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dStr = getLocalDateString(d);
    const dailyHrs = sleepMap[dStr] || 0;
    sleepSum += Math.min(dailyHrs / sleepTarget, 1.0);
  }
  const sleepScore = (sleepSum / 7) * 100;

  const totalScore = Math.round(
    0.3 * calorieScore + 
    0.3 * workoutScore + 
    0.2 * waterScore + 
    0.2 * sleepScore
  );

  return {
    calorieAdherence: Math.round(calorieScore),
    workoutAdherence: Math.round(workoutScore),
    waterAdherence: Math.round(waterScore),
    sleepAdherence: Math.round(sleepScore),
    totalScore
  };
};

// @desc    Generate or fetch latest Fitness Twin Snapshot
// @route   GET /api/fitness-twin/latest
// @access  Private
const getLatestSnapshot = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const targetWeight = user.profile.weightGoal || user.profile.weight;
    const progressLogs = await ProgressLog.find({ user: req.user.id }).sort({ date: -1 });
    const currentWeight = progressLogs.length > 0 ? progressLogs[0].weight : user.profile.weight;

    // Check if we already generated a snapshot today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const existingToday = await FitnessTwinSnapshot.findOne({
      user: req.user.id,
      date: { $gte: startOfToday }
    });

    if (existingToday) {
      return res.status(200).json({ success: true, snapshot: existingToday });
    }

    // Calculations
    const projection = await getWeightProjection(req.user.id, targetWeight);
    const plateau = await detectPlateau(req.user.id, targetWeight, currentWeight);
    const health = await getWeeklyHealthMetrics(req.user.id, user.profile);

    // AI Narrative Generation
    let narrative = `Your Weekly Health Score is ${health.totalScore}/100. `;
    if (projection.label === "Not enough data yet") {
      narrative += "Add more progress weight logs (need 2+ weeks) to unlock target completion predictions. ";
    } else if (projection.label === "Trajectory not aligned with goal") {
      narrative += "Your current weight trajectory is not moving toward your target weight. Adjust your calorie balance to align with your targets. ";
    } else {
      narrative += `Based on current progress, you are projected to reach your goal weight of ${targetWeight} kg by ${projection.label}. `;
    }

    if (plateau) {
      narrative += "Plateau warning: weight is stalled despite nutrition log compliance. Try varying workout intensity or re-assessing base calorie targets. ";
    }

    // Attempt Gemini call
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });

        const prompt = `You are a fitness twin analysis module in the MaxxFit app.
Formulate a short, highly personalized, premium narrative feedback (max 100 words).
Focus on:
- Health Score: ${health.totalScore}/100 (Calorie adherence: ${health.calorieAdherence}%, Workout: ${health.workoutAdherence}%, Water: ${health.waterAdherence}%, Sleep: ${health.sleepAdherence}%)
- Weight Projection: ${projection.label}
- Weight Change Rate: ${projection.weeklyRate.toFixed(2)} kg/week
- Plateau Stalled: ${plateau ? 'YES' : 'NO'}
- Goals: Target Weight: ${targetWeight}kg, Current Weight: ${currentWeight}kg

Analyze these metrics directly, celebrate high metrics, highlight weak spots, and explain the plateau if true. Do not return markdown headers or lists, keep it as a conversational paragraph under 100 words.`;

        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        });
        const geminiText = result.response.text().trim();
        if (geminiText) {
          narrative = geminiText;
        }
      } catch (geminiError) {
        console.error("Gemini Fitness Twin narrative generation failed:", geminiError);
      }
    }

    const snapshot = await FitnessTwinSnapshot.create({
      user: req.user.id,
      date: new Date(),
      projectedGoalDate: projection.label,
      plateau,
      healthScore: health.totalScore,
      geminiNarrative: narrative,
      metrics: {
        calorieAdherence: health.calorieAdherence,
        workoutAdherence: health.workoutAdherence,
        waterAdherence: health.waterAdherence,
        sleepAdherence: health.sleepAdherence,
        weightChangeRate: projection.weeklyRate
      }
    });

    res.status(201).json({
      success: true,
      snapshot
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical Fitness Twin snapshots
// @route   GET /api/fitness-twin/history
// @access  Private
const getSnapshotHistory = async (req, res, next) => {
  try {
    const history = await FitnessTwinSnapshot.find({ user: req.user.id })
      .sort({ date: 1 })
      .limit(30);

    res.status(200).json({
      success: true,
      history
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLatestSnapshot,
  getSnapshotHistory
};
