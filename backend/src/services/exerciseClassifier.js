/**
 * Exercise Classification Engine
 * A multi-stage classification pipeline for determining exercise difficulty levels.
 * Stage 1: Explicit Dictionary Match (100% confidence)
 * Stage 2: Attribute-Based Intelligent Classification (Calculated confidence)
 * Stage 3: Name-Based Keyword Fallback / Manual Review Queue (Confidence < 75%)
 */

const EXPLICIT_DICTIONARY = {
  // --- Beginner Exercises ---
  "Wall Push-up": "Beginner",
  "Wall Push-ups": "Beginner",
  "Knee Push-up": "Beginner",
  "Knee Push-ups": "Beginner",
  "Incline Push-up": "Beginner",
  "Incline Push-ups": "Beginner",
  "Machine Chest Press": "Beginner",
  "Chest Press Machine": "Beginner",
  "Bodyweight Squat": "Beginner",
  "Bodyweight Squats": "Beginner",
  "Seated Row Machine": "Beginner",
  "Seated Cable Row": "Beginner",
  "Lat Pulldown": "Beginner",
  "Dumbbell Shoulder Press": "Beginner",
  "Seated Dumbbell Shoulder Press": "Beginner",
  "Glute Bridge": "Beginner",
  "Glute Bridges": "Beginner",
  "Plank": "Beginner",
  "Planks": "Beginner",
  "Walking Lunges": "Beginner",
  "Walking Dumbbell Lunges": "Beginner",
  "Lying Leg Curl": "Beginner",
  "Leg Press": "Beginner",
  "Leg Extensions": "Beginner",
  "Dumbbell Lateral Raise": "Beginner",
  "Dumbbell Bicep Curl": "Beginner",
  "Hammer Curl": "Beginner",
  "Tricep Overhead Extension": "Beginner",
  "Tricep Rope Pushdown": "Beginner",
  "Russian Twist": "Beginner",
  "Treadmill Interval Run": "Beginner",
  "Squat Beginner": "Beginner",
  "Lunges Beginner": "Beginner",
  "Power Point Plank": "Beginner",

  // --- Intermediate Exercises ---
  "Push-up": "Intermediate",
  "Push-ups": "Intermediate",
  "Dumbbell Bench Press": "Intermediate",
  "Incline Dumbbell Press": "Intermediate",
  "Bulgarian Split Squat": "Intermediate",
  "Bulgarian Split Squats": "Intermediate",
  "Romanian Deadlift": "Intermediate",
  "Chest Fly": "Intermediate",
  "Pull-up": "Intermediate",
  "Pull-ups": "Intermediate",
  "Bent-Over Barbell Row": "Intermediate",
  "Bent Over Row": "Intermediate",
  "Barbell Row": "Intermediate",
  "Barbell Rows": "Intermediate",
  "Arnold Press": "Intermediate",
  "Arnold Presses": "Intermediate",
  "Goblet Squat": "Intermediate",
  "Goblet Squats": "Intermediate",
  "Burpees": "Intermediate",
  "Burpee": "Intermediate",
  "Hanging Leg Raise": "Intermediate",
  "Hanging Leg Raises": "Intermediate",
  "Barbell Overhead Press": "Intermediate",
  "Overhead Press": "Intermediate",
  "Seated Dumbbell Row": "Intermediate",

  // --- Advanced Exercises ---
  "Barbell Bench Press": "Advanced",
  "Incline Barbell Press": "Advanced",
  "Barbell Back Squat": "Advanced",
  "Barbell Squat": "Advanced",
  "Front Squat": "Advanced",
  "Conventional Deadlift": "Advanced",
  "Sumo Deadlift": "Advanced",
  "Deadlift": "Advanced",
  "Weighted Pull-up": "Advanced",
  "Weighted Pull-ups": "Advanced",
  "Weighted Dips": "Advanced",
  "Deficit Push-up": "Advanced",
  "Deficit Push-ups": "Advanced",
  "Handstand Push-up": "Advanced",
  "Handstand Push-ups": "Advanced",
  "Muscle-up": "Advanced",
  "Muscle-ups": "Advanced",
  "Muscleups": "Advanced",
  "Full Maltese": "Advanced",
  "Flag": "Advanced",
  "Human Flag": "Advanced",
  "Clean & Jerk": "Advanced",
  "Clean and Jerk": "Advanced",
  "Snatch": "Advanced",
  "Turkish Get-Up": "Advanced",
  "Turkish Get-up": "Advanced",
  "Pistol Squat": "Advanced",
  "Pistol Squats": "Advanced",
  "Behind the Neck Press": "Advanced",
  "Dragon Flag": "Advanced",
  "L-Sit": "Advanced",
  "Weighted Chin-ups": "Advanced",
  "Hack Squat": "Advanced",
  "Hip Thrust": "Advanced",
  "Farmer Carry": "Advanced",
  "Farmer's Walk": "Advanced"
};

/**
 * Stage 2: Attribute-Based Intelligent Classification
 * Assigns classifications based on structured attributes: equipment, muscleGroup, animationType, and legacy difficulty.
 */
const classifyByAttributes = (exercise) => {
  const equipment = (exercise.equipment || '').toLowerCase().trim();
  const muscleGroup = (exercise.muscleGroup || '').toLowerCase().trim();
  const animationType = (exercise.animationType || '').toLowerCase().trim();
  const legacyDiff = (exercise.difficulty || '').toLowerCase().trim();

  // Machine or Cable based exercises are generally stable, low-injury, and machine-guided.
  if (equipment === 'machine' || equipment === 'cable') {
    if (legacyDiff === 'advanced') {
      return {
        difficultyLevel: 'Advanced',
        confidence: 0.85,
        reason: 'Stage 2: Machine/Cable equipment with legacy advanced classification.'
      };
    }
    if (legacyDiff === 'intermediate') {
      return {
        difficultyLevel: 'Intermediate',
        confidence: 0.90,
        reason: 'Stage 2: Machine/Cable equipment with legacy intermediate classification.'
      };
    }
    // If it's an isolation movement (curl, extension, raise) or legacy beginner
    if (animationType === 'curl' || animationType === 'hinge' || legacyDiff === 'beginner') {
      return {
        difficultyLevel: 'Beginner',
        confidence: 0.95,
        reason: `Stage 2: Machine/Cable equipment with isolation pattern (${animationType}) and beginner designation.`
      };
    }
    // If it is a compound press/pull machine
    return {
      difficultyLevel: 'Intermediate',
      confidence: 0.85,
      reason: `Stage 2: Machine/Cable compound equipment.`
    };
  }

  // Dumbbells offer independent arm path, moderate stabilization needed.
  if (equipment === 'dumbbell') {
    if (legacyDiff === 'advanced') {
      return {
        difficultyLevel: 'Advanced',
        confidence: 0.85,
        reason: 'Stage 2: Dumbbell equipment with legacy advanced classification.'
      };
    }
    if (legacyDiff === 'beginner' && (animationType === 'curl' || animationType === 'raise')) {
      return {
        difficultyLevel: 'Beginner',
        confidence: 0.85,
        reason: 'Stage 2: Dumbbell isolation raise/curl.'
      };
    }
    return {
      difficultyLevel: 'Intermediate',
      confidence: 0.90,
      reason: 'Stage 2: Dumbbell free-weight compound/multi-joint movement.'
    };
  }

  // Barbells require high core/spinal stabilization and carry higher load/injury risk.
  if (equipment === 'barbell') {
    if (legacyDiff === 'advanced' || animationType === 'squat' || animationType === 'hinge' || animationType === 'push' || animationType === 'press') {
      return {
        difficultyLevel: 'Advanced',
        confidence: 0.90,
        reason: 'Stage 2: Barbell compound movement requiring spinal loading or legacy advanced.'
      };
    }
    return {
      difficultyLevel: 'Intermediate',
      confidence: 0.80,
      reason: 'Stage 2: Barbell isolation or simple movement.'
    };
  }

  // Cardio specific cardiorespiratory movements (low-skill bodyweight)
  if (muscleGroup === 'cardio') {
    if (legacyDiff === 'beginner') {
      return {
        difficultyLevel: 'Beginner',
        confidence: 0.90,
        reason: 'Stage 2: Simple cardiorespiratory movement.'
      };
    }
    if (legacyDiff === 'intermediate') {
      return {
        difficultyLevel: 'Intermediate',
        confidence: 0.85,
        reason: 'Stage 2: Intermediate cardio conditioning.'
      };
    }
  }

  return null; // Could not confidently classify using attributes only
};

/**
 * Stage 3: Name Fallback heuristic checks
 */
const classifyByNameFallback = (name) => {
  const normName = name.trim().replace(/\s+/g, ' ').toLowerCase();

  // Advanced keywords
  if (
    normName.includes('clean &') ||
    normName.includes('clean and') ||
    normName.includes('snatch') ||
    normName.includes('jerk') ||
    normName.includes('muscle-up') ||
    normName.includes('muscle up') ||
    normName.includes('maltese') ||
    normName.includes('pistol squat') ||
    normName.includes('handstand') ||
    normName.includes('flag') ||
    normName.includes('deficit') ||
    normName.includes('deadlift') ||
    normName.includes('weighted pull') ||
    normName.includes('weighted dip') ||
    normName.includes('back squat') ||
    normName.includes('front squat') ||
    normName.includes('get-up') ||
    normName.includes('get up') ||
    normName.includes('turkish') ||
    normName.includes('one-arm push') ||
    normName.includes('one arm push') ||
    normName.includes('one-arm pull') ||
    normName.includes('one arm pull')
  ) {
    return {
      difficultyLevel: 'Advanced',
      confidence: 0.85,
      reason: 'Stage 3 Fallback: Name matches high-skill/high-load indicators.'
    };
  }

  // Intermediate keywords
  if (
    normName.includes('barbell') ||
    normName.includes('dumbbell bench') ||
    normName.includes('dumbbell press') ||
    normName.includes('bulgarian') ||
    normName.includes('romanian') ||
    normName.includes('fly') ||
    normName.includes('pull-up') ||
    normName.includes('pullup') ||
    normName.includes('chin-up') ||
    normName.includes('chinup') ||
    normName.includes('arnold') ||
    normName.includes('goblet') ||
    normName.includes('burpee') ||
    normName.includes('hanging leg') ||
    normName.includes('hanging knee')
  ) {
    return {
      difficultyLevel: 'Intermediate',
      confidence: 0.80,
      reason: 'Stage 3 Fallback: Name matches free-weight or compound pattern.'
    };
  }

  // Beginner keywords
  if (
    normName.includes('wall') ||
    normName.includes('knee') ||
    normName.includes('incline push') ||
    normName.includes('machine') ||
    normName.includes('cable row') ||
    normName.includes('pulldown') ||
    normName.includes('glute bridge') ||
    normName.includes('plank') ||
    normName.includes('walking lunge') ||
    normName.includes('bicep curl') ||
    normName.includes('hammer curl') ||
    normName.includes('tricep extension') ||
    normName.includes('rope pushdown') ||
    normName.includes('russian twist') ||
    normName.includes('treadmill') ||
    normName.includes('assisted') ||
    normName.includes('bodyweight')
  ) {
    return {
      difficultyLevel: 'Beginner',
      confidence: 0.80,
      reason: 'Stage 3 Fallback: Name matches beginner-safe patterns.'
    };
  }

  return null;
};

/**
 * Main classification pipeline
 */
const classifyExercise = (exercise) => {
  const name = exercise.name || '';
  const normName = name.trim().replace(/\s+/g, ' ');

  // Stage 1: Explicit Dictionary
  if (EXPLICIT_DICTIONARY[normName]) {
    return {
      difficultyLevel: EXPLICIT_DICTIONARY[normName],
      confidence: 1.0,
      reason: 'Stage 1: Explicit dictionary match.',
      needsManualReview: false
    };
  }

  // Stage 2: Attribute-Based Classifier
  const attrResult = classifyByAttributes(exercise);
  if (attrResult && attrResult.confidence >= 0.75) {
    return {
      ...attrResult,
      needsManualReview: false
    };
  }

  // Stage 3: Name Fallback
  const fallbackResult = classifyByNameFallback(name);
  if (fallbackResult && fallbackResult.confidence >= 0.75) {
    return {
      ...fallbackResult,
      needsManualReview: false
    };
  }

  // Stage 4: Safety Default / Flag for manual review
  let suggested = 'Intermediate';
  if (exercise.difficulty) {
    const orig = exercise.difficulty.toLowerCase().trim();
    if (orig === 'beginner') suggested = 'Beginner';
    else if (orig === 'advanced') suggested = 'Advanced';
  }

  return {
    difficultyLevel: suggested, // default fallback
    confidence: 0.40,
    reason: 'Stage 4: Confidence threshold unmet. Flagged for manual review queue.',
    needsManualReview: true
  };
};

module.exports = {
  classifyExercise
};
