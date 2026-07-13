const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

/**
 * Calculates current workout streak and monthly workout count.
 * @param {Array} logs - User's workout logs
 * @param {Object} workoutPlan - User's workout plan containing weekSplit
 * @returns {Object} { currentStreak, monthlyCount }
 */
const calculateWorkoutStreak = (logs, workoutPlan) => {
  if (!logs || logs.length === 0) {
    return { currentStreak: 0, monthlyCount: 0 };
  }

  // 1. Calculate monthly count (current calendar month)
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const monthlyCount = logs.filter(log => {
    const logDate = new Date(log.date);
    return logDate.getFullYear() === currentYear && logDate.getMonth() === currentMonth;
  }).length;

  // 2. Set up logged dates set
  const dateStrings = new Set();
  logs.forEach(log => {
    if (log.date) {
      dateStrings.add(getLocalDateString(new Date(log.date)));
    }
  });

  const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

  const checkIsRestDay = (dayName) => {
    if (!workoutPlan || !workoutPlan.weekSplit) {
      return false; // Old behavior fallback: no rest days if plan is missing
    }
    const dayData = workoutPlan.weekSplit[dayName];
    return !dayData || dayData.type === 'Rest';
  };

  let currentStreak = 0;
  let checkDate = new Date(); // Start checking from today
  let iterations = 0;
  const maxIterations = 1000; // Safeguard against infinite loops

  while (iterations < maxIterations) {
    iterations++;
    const checkStr = getLocalDateString(checkDate);
    
    // Determine day of the week for checkDate
    const parts = checkStr.split('-');
    const localDateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const dayName = daysOfWeek[localDateObj.getDay()];

    const isRest = checkIsRestDay(dayName);
    const hasLogged = dateStrings.has(checkStr);

    if (isRest) {
      // Rest day: skip it, doesn't count towards streak, doesn't break it
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      // Workout day
      if (hasLogged) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        // If it's today and they haven't logged it yet, don't break the streak
        const todayStr = getLocalDateString(new Date());
        if (checkStr === todayStr) {
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          // Missed workout day in the past: streak is broken!
          break;
        }
      }
    }
  }

  return { currentStreak, monthlyCount };
};

module.exports = {
  calculateWorkoutStreak,
  getLocalDateString
};
