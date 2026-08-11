/**
 * Maps any achievement to its corresponding feature page in MaxxFit
 * based on its actionPath, category, ID, title, or description.
 *
 * @param {Object} achievement
 * @returns {string} Target route URL (e.g. '/water', '/workout-plan', '/calculator', '/sleep')
 */
export const getAchievementActionPath = (achievement) => {
  if (!achievement) return '/calculator';

  const id = (achievement.id || '').toLowerCase();
  const title = (achievement.title || '').toLowerCase();
  const desc = (achievement.desc || '').toLowerCase();
  const howToGet = (achievement.howToGet || '').toLowerCase();
  const category = (achievement.category || '').toLowerCase();
  const explicitPath = achievement.actionPath;

  // 1. Water & Hydration
  if (
    id.includes('water') || id.includes('hydration') || id.includes('fluid') ||
    title.includes('water') || title.includes('hydration') || title.includes('fluid') ||
    desc.includes('water') || desc.includes('hydration') || desc.includes('3.0l') || desc.includes('fluid') ||
    howToGet.includes('water') || howToGet.includes('hydration') ||
    category === 'water' || category === 'hydration' ||
    achievement.waterReq !== undefined
  ) {
    return '/water';
  }

  // 2. Workout, Fitness, Training & Exercise
  if (
    id.includes('workout') || id.includes('exercise') || id.includes('athlete') || id.includes('gym') || id.includes('iron') || id.includes('lift') ||
    title.includes('workout') || title.includes('exercise') || title.includes('athlete') || title.includes('iron') || title.includes('gym') ||
    desc.includes('workout') || desc.includes('exercise') || desc.includes('training') || desc.includes('gym') || desc.includes('session') ||
    howToGet.includes('workout') || howToGet.includes('exercise') || howToGet.includes('training') ||
    category === 'workout' || category === 'fitness' ||
    achievement.workoutReq !== undefined
  ) {
    return '/workout-plan';
  }

  // 3. Sleep & Night Recovery
  if (
    id.includes('sleep') || id.includes('night') || id.includes('bedtime') || id.includes('recovery') ||
    title.includes('sleep') || title.includes('night') || title.includes('recovery') ||
    desc.includes('sleep') || desc.includes('bedtime') || desc.includes('recovery') ||
    howToGet.includes('sleep') ||
    category === 'sleep' || category === 'recovery' ||
    achievement.sleepReq !== undefined
  ) {
    return '/sleep';
  }

  // 4. Challenges & Quests
  if (
    id.includes('challenge') || title.includes('challenge') || desc.includes('challenge') ||
    category === 'challenge' || category === 'challenges'
  ) {
    return '/challenges';
  }

  // 5. League & Rank Milestones
  if (
    id.includes('league') || id.includes('rank') || id.includes('rookie') || id.includes('beast') || id.includes('titan') || id.includes('alpha') || id.includes('legend') ||
    category === 'league' ||
    achievement.minXP !== undefined
  ) {
    return '/profile';
  }

  // 6. Streaks
  if (id.includes('streak') || title.includes('streak') || desc.includes('streak') || achievement.streakReq !== undefined) {
    if (desc.includes('workout') || title.includes('warrior')) {
      return '/workout-plan';
    }
    // Default streak action goes to workout plan where user can log their daily workout
    return '/workout-plan';
  }

  // 7. Nutrition, Diet, Meals & Calories
  if (
    id.includes('meal') || id.includes('nutrition') || id.includes('calorie') || id.includes('food') || id.includes('protein') || id.includes('macro') || id.includes('first_step') ||
    title.includes('meal') || title.includes('nutrition') || title.includes('calorie') || title.includes('protein') || title.includes('macro') || title.includes('food') ||
    desc.includes('meal') || desc.includes('nutrition') || desc.includes('calorie') || desc.includes('protein') || desc.includes('macro') || desc.includes('food') ||
    howToGet.includes('meal') || howToGet.includes('food') || howToGet.includes('calorie') ||
    category === 'nutrition' || category === 'food'
  ) {
    return '/calculator';
  }

  // 8. If explicit valid path is defined, use it
  if (explicitPath && explicitPath !== '/calculator') {
    return explicitPath;
  }

  return '/calculator';
};
