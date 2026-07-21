const Exercise = require('../models/Exercise');
const WorkoutPlan = require('../models/WorkoutPlan');
const exerciseFilterService = require('../services/exerciseFilterService');

// Weekly Split Generator Logic
const generateSplit = (exercises, profile) => {
  const goal = profile.fitnessGoal || 'general_health';
  const exp = profile.experienceLevel || 'beginner';

  const restDaysCount = typeof profile.restDaysCount === 'number' ? profile.restDaysCount : 2;
  const preferredRestDays = Array.isArray(profile.preferredRestDays) && profile.preferredRestDays.length > 0
    ? profile.preferredRestDays
    : ['Saturday', 'Sunday'];

  const restDaysLower = preferredRestDays.map(d => d.toLowerCase());
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const workoutDays = weekdays.filter(d => !restDaysLower.includes(d));
  const numWorkoutDays = workoutDays.length;

  let workoutSequence = [];
  if (numWorkoutDays === 3) {
    if (goal === 'fat_loss') {
      workoutSequence = ['Full Body Day', 'Cardio & Core Day', 'Full Body Day'];
    } else {
      workoutSequence = ['Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)'];
    }
  } else if (numWorkoutDays === 4) {
    if (goal === 'fat_loss') {
      workoutSequence = ['Upper Body Day', 'Lower Body Day', 'Cardio & Core Day', 'Full Body Day'];
    } else {
      workoutSequence = ['Upper Body Day', 'Lower Body Day', 'Upper Body Day', 'Lower Body Day'];
    }
  } else if (numWorkoutDays === 5) {
    if (goal === 'fat_loss') {
      workoutSequence = ['Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)', 'Cardio & Core Day', 'Full Body Day'];
    } else {
      workoutSequence = ['Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)', 'Upper Body Day', 'Lower Body Day'];
    }
  } else {
    if (goal === 'fat_loss') {
      workoutSequence = ['Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)', 'Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Cardio & Core Day'];
    } else {
      workoutSequence = ['Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)', 'Push Day (Chest/Shoulders/Triceps)', 'Pull Day (Back/Biceps)', 'Leg Day (Quadriceps/Hamstrings/Core)'];
    }
  }

  const selectExercisesForDay = (type) => {
    let chestCount = 0, backCount = 0, legsCount = 0, shouldersCount = 0, armsCount = 0, coreCount = 0, cardioCount = 0, tricepsCount = 0, bicepsCount = 0;

    if (type.startsWith('Full Body')) {
      if (exp === 'beginner') {
        chestCount = 1; backCount = 1; legsCount = 1; shouldersCount = 1; armsCount = 1;
      } else if (exp === 'intermediate') {
        chestCount = 1; backCount = 1; legsCount = 2; shouldersCount = 1; armsCount = 1; coreCount = 1;
      } else {
        chestCount = 1; backCount = 1; legsCount = 2; shouldersCount = 1; armsCount = 1; coreCount = 1;
      }
    } else if (type.startsWith('Upper Body')) {
      if (exp === 'beginner') {
        chestCount = 1; backCount = 1; shouldersCount = 1; armsCount = 1;
      } else if (exp === 'intermediate') {
        chestCount = 2; backCount = 2; shouldersCount = 1; armsCount = 1;
      } else {
        chestCount = 2; backCount = 2; shouldersCount = 1; armsCount = 1;
      }
    } else if (type.startsWith('Lower Body') || type.startsWith('Leg Day')) {
      if (exp === 'beginner') {
        legsCount = 3; coreCount = 1;
      } else if (exp === 'intermediate') {
        legsCount = 3; coreCount = 1;
      } else {
        legsCount = 4; coreCount = 2;
      }
    } else if (type.startsWith('Push Day')) {
      if (exp === 'beginner') {
        chestCount = 2; shouldersCount = 1; tricepsCount = 1;
      } else if (exp === 'intermediate') {
        chestCount = 2; shouldersCount = 2; tricepsCount = 1;
      } else {
        chestCount = 2; shouldersCount = 2; tricepsCount = 2;
      }
    } else if (type.startsWith('Pull Day')) {
      if (exp === 'beginner') {
        backCount = 2; bicepsCount = 2;
      } else if (exp === 'intermediate') {
        backCount = 3; bicepsCount = 2;
      } else {
        backCount = 4; bicepsCount = 2;
      }
    } else if (type.startsWith('Cardio & Core')) {
      if (exp === 'beginner') {
        cardioCount = 2; coreCount = 2;
      } else if (exp === 'intermediate') {
        cardioCount = 2; coreCount = 2;
      } else {
        cardioCount = 3; coreCount = 2;
      }
    }

    const selectedList = [
      ...exerciseFilterService.selectExercises(exercises, 'Chest', chestCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Back', backCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Legs', legsCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Shoulders', shouldersCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Cardio', cardioCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Core', coreCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Triceps', tricepsCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Biceps', bicepsCount, exp, goal),
      ...exerciseFilterService.selectExercises(exercises, 'Arms', armsCount, exp, goal)
    ];

    return selectedList;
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

  let workoutIndex = 0;
  weekdays.forEach(day => {
    if (!restDaysLower.includes(day)) {
      const type = workoutSequence[workoutIndex % workoutSequence.length];
      split[day] = {
        type: type,
        exercises: selectExercisesForDay(type)
      };
      workoutIndex++;
    }
  });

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

// @desc    Get all available exercises in the database
// @route   GET /api/workout-plan/exercises
// @access  Private
const getAllExercises = async (req, res, next) => {
  try {
    const exercises = await Exercise.find({});
    res.status(200).json({ success: true, exercises });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWorkoutPlan,
  regenerateWorkoutPlan,
  generateSplit,
  getAllExercises
};
