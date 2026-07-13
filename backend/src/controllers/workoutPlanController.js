const Exercise = require('../models/Exercise');
const WorkoutPlan = require('../models/WorkoutPlan');

// Weekly Split Generator Logic
const generateSplit = (exercises, profile) => {
  const goal = profile.fitnessGoal || 'general_health';
  const exp = profile.experienceLevel || 'beginner';

  const filterExercises = (muscleGroups, difficultyLevels) => {
    return exercises.filter(e => 
      muscleGroups.includes(e.muscleGroup) && 
      difficultyLevels.includes(e.difficulty)
    );
  };

  let diffLevels = ['beginner'];
  if (exp === 'intermediate') {
    diffLevels = ['beginner', 'intermediate'];
  } else if (exp === 'advanced') {
    diffLevels = ['beginner', 'intermediate', 'advanced'];
  }

  const adjustReps = (exercise) => {
    if (goal === 'fat_loss') return '12-15';
    if (goal === 'muscle_gain') return '8-10';
    return exercise.repsGuidance;
  };

  const pickExercises = (pool, count) => {
    if (pool.length === 0) return [];
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(ex => ({
      exercise: ex._id,
      sets: ex.setsGuidance,
      reps: adjustReps(ex)
    }));
  };

  const split = {
    monday: { type: 'Rest', exercises: [] },
    tuesday: { type: 'Rest', exercises: [] },
    wednesday: { type: 'Rest', exercises: [] },
    thursday: { type: 'Rest', exercises: [] },
    friday: { type: 'Rest', exercises: [] },
    saturday: { type: 'Rest', exercises: [] },
    sunday: { type: 'Rest', exercises: [] }
  };

  if (exp === 'beginner') {
    const selectBeginnerFullBody = () => {
      const chest = pickExercises(filterExercises(['Chest'], diffLevels), 1);
      const back = pickExercises(filterExercises(['Back'], diffLevels), 1);
      const legs = pickExercises(filterExercises(['Legs'], diffLevels), 1);
      const shoulders = pickExercises(filterExercises(['Shoulders'], diffLevels), 1);
      const armsOrCore = pickExercises(filterExercises(['Arms', 'Core'], diffLevels), 1);
      return [...legs, ...chest, ...back, ...shoulders, ...armsOrCore];
    };

    split.monday = { type: 'Full Body Day', exercises: selectBeginnerFullBody() };
    split.wednesday = { type: 'Full Body Day', exercises: selectBeginnerFullBody() };
    split.friday = { type: 'Full Body Day', exercises: selectBeginnerFullBody() };

  } else if (exp === 'intermediate') {
    const selectUpper = () => {
      const chest = pickExercises(filterExercises(['Chest'], diffLevels), 2);
      const back = pickExercises(filterExercises(['Back'], diffLevels), 2);
      const shoulders = pickExercises(filterExercises(['Shoulders'], diffLevels), 1);
      const arms = pickExercises(filterExercises(['Arms'], diffLevels), 1);
      return [...chest, ...back, ...shoulders, ...arms];
    };

    const selectLower = () => {
      const legs = pickExercises(filterExercises(['Legs'], diffLevels), 3);
      const core = pickExercises(filterExercises(['Core'], diffLevels), 1);
      return [...legs, ...core];
    };

    split.monday = { type: 'Upper Body Day', exercises: selectUpper() };
    split.tuesday = { type: 'Lower Body Day', exercises: selectLower() };
    split.thursday = { type: 'Upper Body Day', exercises: selectUpper() };
    split.friday = { type: 'Lower Body Day', exercises: selectLower() };

  } else {
    // Advanced
    const selectPush = () => {
      const chest = pickExercises(filterExercises(['Chest'], diffLevels), 2);
      const shoulders = pickExercises(filterExercises(['Shoulders'], diffLevels), 2);
      const arms = pickExercises(filterExercises(['Arms'], diffLevels).filter(e => e.name.toLowerCase().includes('tricep')), 1);
      return [...chest, ...shoulders, ...arms];
    };

    const selectPull = () => {
      const back = pickExercises(filterExercises(['Back'], diffLevels), 3);
      const biceps = pickExercises(filterExercises(['Arms'], diffLevels).filter(e => e.name.toLowerCase().includes('bicep') || e.name.toLowerCase().includes('hammer')), 2);
      return [...back, ...biceps];
    };

    const selectLegs = () => {
      const legs = pickExercises(filterExercises(['Legs'], diffLevels), 3);
      const core = pickExercises(filterExercises(['Core'], diffLevels), 1);
      return [...legs, ...core];
    };

    const selectUpper = () => {
      const chest = pickExercises(filterExercises(['Chest'], diffLevels), 2);
      const back = pickExercises(filterExercises(['Back'], diffLevels), 2);
      const shoulders = pickExercises(filterExercises(['Shoulders'], diffLevels), 1);
      return [...chest, ...back, ...shoulders];
    };

    const selectLower = () => {
      const legs = pickExercises(filterExercises(['Legs'], diffLevels), 3);
      const core = pickExercises(filterExercises(['Core'], diffLevels), 1);
      return [...legs, ...core];
    };

    split.monday = { type: 'Push Day (Chest/Shoulders/Triceps)', exercises: selectPush() };
    split.tuesday = { type: 'Pull Day (Back/Biceps)', exercises: selectPull() };
    split.wednesday = { type: 'Leg Day (Quadriceps/Hamstrings/Core)', exercises: selectLegs() };
    split.friday = { type: 'Upper Body Day', exercises: selectUpper() };
    split.saturday = { type: 'Lower Body Day', exercises: selectLower() };
  }

  // Replace one rest day with Cardio & Core for Fat Loss
  if (goal === 'fat_loss') {
    const cardioPool = filterExercises(['Cardio'], diffLevels);
    const corePool = filterExercises(['Core'], diffLevels);
    if (cardioPool.length > 0 && corePool.length > 0) {
      const cardio = pickExercises(cardioPool, 2);
      const core = pickExercises(corePool, 1);
      const cardioWorkout = {
        type: 'Cardio & Core Day',
        exercises: [...cardio, ...core]
      };
      
      if (exp === 'beginner') {
        split.saturday = cardioWorkout;
      } else if (exp === 'intermediate') {
        split.wednesday = cardioWorkout;
      } else {
        split.thursday = cardioWorkout;
      }
    }
  }

  return split;
};

// @desc    Get or auto-generate weekly workout plan
// @route   GET /api/workout-plan
// @access  Private
const getWorkoutPlan = async (req, res, next) => {
  try {
    let workoutPlan = await WorkoutPlan.findOne({ user: req.user.id })
      .populate('weekSplit.monday.exercises.exercise')
      .populate('weekSplit.tuesday.exercises.exercise')
      .populate('weekSplit.wednesday.exercises.exercise')
      .populate('weekSplit.thursday.exercises.exercise')
      .populate('weekSplit.friday.exercises.exercise')
      .populate('weekSplit.saturday.exercises.exercise')
      .populate('weekSplit.sunday.exercises.exercise');

    if (!workoutPlan) {
      const exercises = await Exercise.find({});
      if (exercises.length === 0) {
        return res.status(404).json({ success: false, error: 'No exercises found in library' });
      }

      const generatedSplit = generateSplit(exercises, req.user.profile);

      workoutPlan = await WorkoutPlan.create({
        user: req.user.id,
        weekSplit: generatedSplit
      });

      workoutPlan = await WorkoutPlan.findById(workoutPlan._id)
        .populate('weekSplit.monday.exercises.exercise')
        .populate('weekSplit.tuesday.exercises.exercise')
        .populate('weekSplit.wednesday.exercises.exercise')
        .populate('weekSplit.thursday.exercises.exercise')
        .populate('weekSplit.friday.exercises.exercise')
        .populate('weekSplit.saturday.exercises.exercise')
        .populate('weekSplit.sunday.exercises.exercise');
    }

    res.status(200).json({ success: true, workoutPlan });
  } catch (error) {
    next(error);
  }
};

// @desc    Force regenerate weekly workout split plan
// @route   POST /api/workout-plan/regenerate
// @access  Private
const regenerateWorkoutPlan = async (req, res, next) => {
  try {
    const exercises = await Exercise.find({});
    if (exercises.length === 0) {
      return res.status(404).json({ success: false, error: 'No exercises found in library' });
    }

    const generatedSplit = generateSplit(exercises, req.user.profile);

    let workoutPlan = await WorkoutPlan.findOneAndUpdate(
      { user: req.user.id },
      { weekSplit: generatedSplit },
      { new: true, upsert: true }
    );

    workoutPlan = await WorkoutPlan.findById(workoutPlan._id)
      .populate('weekSplit.monday.exercises.exercise')
      .populate('weekSplit.tuesday.exercises.exercise')
      .populate('weekSplit.wednesday.exercises.exercise')
      .populate('weekSplit.thursday.exercises.exercise')
      .populate('weekSplit.friday.exercises.exercise')
      .populate('weekSplit.saturday.exercises.exercise')
      .populate('weekSplit.sunday.exercises.exercise');

    res.status(200).json({ success: true, workoutPlan });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWorkoutPlan,
  regenerateWorkoutPlan
};
