/**
 * Exercise Filtering Service
 * Manages exercise selection based on user workout experience and fitness goals.
 */

const selectExercises = (allExercises, muscleGroup, count, exp, goal) => {
  if (count <= 0) return [];

  // 1. Filter exercises by muscle group
  // For special groups like Triceps or Biceps, filter from Arms pool
  let filtered = [];
  if (muscleGroup === 'Triceps') {
    filtered = allExercises.filter(e => e.muscleGroup === 'Arms' && e.name.toLowerCase().includes('tricep'));
    if (filtered.length === 0) {
      filtered = allExercises.filter(e => e.muscleGroup === 'Arms');
    }
  } else if (muscleGroup === 'Biceps') {
    filtered = allExercises.filter(e => e.muscleGroup === 'Arms' && (e.name.toLowerCase().includes('bicep') || e.name.toLowerCase().includes('hammer')));
    if (filtered.length === 0) {
      filtered = allExercises.filter(e => e.muscleGroup === 'Arms');
    }
  } else {
    filtered = allExercises.filter(e => e.muscleGroup === muscleGroup);
  }

  // 2. Separate into difficulty pools
  const beginnerPool = filtered.filter(e => e.difficultyLevel === 'Beginner');
  const intermediatePool = filtered.filter(e => e.difficultyLevel === 'Intermediate');
  const advancedPool = filtered.filter(e => e.difficultyLevel === 'Advanced');

  // Helper to safely pick random items from a pool
  const pickRandom = (pool, n, avoidList = []) => {
    const available = pool.filter(e => !avoidList.includes(e._id));
    if (available.length === 0) return [];
    const shuffled = [...available].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, n);
  };

  const selected = [];

  // Helper to add unique exercises
  const addFromPool = (pool, targetCount) => {
    if (targetCount <= 0) return;
    const items = pickRandom(pool, targetCount, selected.map(e => e._id));
    selected.push(...items);
  };

  if (exp === 'beginner') {
    // 100% Beginner exercises
    addFromPool(beginnerPool, count);
    
    // Fallback if not enough beginner exercises
    if (selected.length < count) {
      addFromPool(beginnerPool, count - selected.length);
    }
  } 
  else if (exp === 'intermediate') {
    // 80-90% Intermediate, 10-20% Beginner. 0% Advanced.
    // Target 85% Intermediate, 15% Beginner.
    let targetInt = Math.round(count * 0.85);
    if (targetInt === 0 && count > 0 && intermediatePool.length > 0) {
      targetInt = 1;
    }
    const targetBeg = count - targetInt;

    // Pick Intermediate first
    addFromPool(intermediatePool, targetInt);
    // Pick Beginner next
    addFromPool(beginnerPool, targetBeg);

    // Fill remaining from eligible pools (Intermediate first, then Beginner)
    if (selected.length < count) {
      addFromPool(intermediatePool, count - selected.length);
    }
    if (selected.length < count) {
      addFromPool(beginnerPool, count - selected.length);
    }
  } 
  else if (exp === 'advanced') {
    // 70-80% Advanced, 10-20% Intermediate, 5-10% Beginner.
    // Target 75% Advanced, 15% Intermediate, 10% Beginner.
    let targetAdv = Math.round(count * 0.75);
    if (targetAdv === 0 && count > 0 && advancedPool.length > 0) {
      targetAdv = 1;
    }
    
    let targetInt = Math.round(count * 0.15);
    const targetBeg = count - targetAdv - targetInt;

    // Pick Advanced first
    addFromPool(advancedPool, targetAdv);
    // Pick Intermediate next
    addFromPool(intermediatePool, targetInt);
    // Pick Beginner last
    addFromPool(beginnerPool, targetBeg);

    // Fill remaining from eligible pools in order of preference
    if (selected.length < count) {
      addFromPool(advancedPool, count - selected.length);
    }
    if (selected.length < count) {
      addFromPool(intermediatePool, count - selected.length);
    }
    if (selected.length < count) {
      addFromPool(beginnerPool, count - selected.length);
    }
  }

  // Adjust sets and reps based on experience and goal
  const getSetsForExp = (baseSets) => {
    if (exp === 'beginner') return Math.max(2, baseSets - 1);
    if (exp === 'intermediate') return baseSets;
    return baseSets + 1;
  };

  const getRepsForExp = (repsGuidance) => {
    if (goal === 'fat_loss') return '12-15';
    if (goal === 'muscle_gain') {
      if (exp === 'beginner') return '10-12';
      if (exp === 'intermediate') return '8-10';
      return '6-8';
    }
    return repsGuidance;
  };

  return selected.map(ex => ({
    exercise: ex._id,
    sets: getSetsForExp(ex.setsGuidance || 3),
    reps: getRepsForExp(ex.repsGuidance || '10-12')
  }));
};

module.exports = {
  selectExercises
};
