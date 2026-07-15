const Exercise = require('../models/Exercise');

const defaultExercises = [
  {
    "name": "Barbell Bench Press",
    "muscleGroup": "Chest",
    "equipment": "Barbell",
    "setsGuidance": 3,
    "repsGuidance": "8-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0025-EIeI8Vf.gif",
    "formCues": [
      "Keep your feet flat on the floor for stability.",
      "Retract your shoulder blades and puff chest.",
      "Lower bar to mid-chest with control.",
      "Push straight up, keeping elbows at a 45-degree angle."
    ]
  },
  {
    "name": "Incline Dumbbell Press",
    "muscleGroup": "Chest",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0314-ns0SIbU.gif",
    "formCues": [
      "Set bench to a 30-45 degree angle.",
      "Keep feet flat and back pressed to bench.",
      "Lower dumbbells to sides of upper chest.",
      "Press weights up and together over your chest."
    ]
  },
  {
    "name": "Push-ups",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "12-15",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Place hands slightly wider than shoulders.",
      "Maintain a straight plank body line.",
      "Lower chest until it almost touches the floor.",
      "Push up, keeping your core engaged."
    ]
  },
  {
    "name": "Cable Crossover",
    "muscleGroup": "Chest",
    "equipment": "Cable",
    "setsGuidance": 3,
    "repsGuidance": "12-15",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/1269-UKWTJWR.gif",
    "formCues": [
      "Stand with one foot forward for stability.",
      "Lean slightly forward with soft elbow bend.",
      "Bring hands together in a wide arc in front.",
      "Squeeze chest at peak, return slowly."
    ]
  },
  {
    "name": "Pull-ups",
    "muscleGroup": "Back",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "8-10",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "pull",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0652-lBDjFxJ.gif",
    "formCues": [
      "Hang with arms fully extended.",
      "Pull your chest up towards the bar.",
      "Squeeze your shoulder blades at the top.",
      "Lower down with control."
    ]
  },
  {
    "name": "Bent-Over Barbell Row",
    "muscleGroup": "Back",
    "equipment": "Barbell",
    "setsGuidance": 3,
    "repsGuidance": "8-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "pull",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0027-eZyBC3j.gif",
    "formCues": [
      "Hinge at hips with knees slightly bent.",
      "Pull the bar toward your lower chest.",
      "Keep your elbows close to your body.",
      "Squeeze back muscles, lower bar slowly."
    ]
  },
  {
    "name": "Lat Pulldown",
    "muscleGroup": "Back",
    "equipment": "Machine",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "pull",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0198-RVwzP10.gif",
    "formCues": [
      "Sit upright and secure thighs under pads.",
      "Pull the bar down to your upper chest.",
      "Drive your elbows down and back.",
      "Control the weight back to starting position."
    ]
  },
  {
    "name": "Seated Cable Row",
    "muscleGroup": "Back",
    "equipment": "Cable",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "pull",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0861-fUBheHs.gif",
    "formCues": [
      "Sit with knees slightly bent and back straight.",
      "Pull handle toward your abdomen.",
      "Squeeze shoulder blades together.",
      "Extend arms forward with control."
    ]
  },
  {
    "name": "Barbell Overhead Press",
    "muscleGroup": "Shoulders",
    "equipment": "Barbell",
    "setsGuidance": 3,
    "repsGuidance": "8-10",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "press",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0091-kTbSH9h.gif",
    "formCues": [
      "Stand with feet shoulder-width, rack bar on chest.",
      "Press bar straight up, clearing your chin.",
      "Lock arms at top and push head slightly forward.",
      "Lower the bar back to chest under control."
    ]
  },
  {
    "name": "Dumbbell Lateral Raise",
    "muscleGroup": "Shoulders",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "12-15",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "press",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0334-DsgkuIt.gif",
    "formCues": [
      "Stand straight, holding dumbbells at sides.",
      "Raise arms to the sides with a slight elbow bend.",
      "Lift until arms are parallel to the floor.",
      "Lower the weights slowly under control."
    ]
  },
  {
    "name": "Seated Dumbbell Shoulder Press",
    "muscleGroup": "Shoulders",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "press",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0405-znQUdHY.gif",
    "formCues": [
      "Sit with back supported, hold dumbbells at ears.",
      "Press weights straight up until arms lock.",
      "Keep core engaged, do not arch your back.",
      "Lower dumbbells back to ear level slowly."
    ]
  },
  {
    "name": "Barbell Squat",
    "muscleGroup": "Legs",
    "equipment": "Barbell",
    "setsGuidance": 4,
    "repsGuidance": "8-10",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "squat",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0043-qXTaZnJ.gif",
    "formCues": [
      "Keep your feet shoulder-width apart, toes slightly out.",
      "Brace your core and keep back straight.",
      "Lower until your thighs are parallel to the floor.",
      "Drive up through your heels, knees aligned with toes."
    ]
  },
  {
    "name": "Leg Press",
    "muscleGroup": "Legs",
    "equipment": "Machine",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "squat",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/1463-2Qh2J1e.gif",
    "formCues": [
      "Place feet hip-width apart on platform.",
      "Lower platform slowly, bending knees to 90 degrees.",
      "Do not allow lower back to lift off seat.",
      "Push platform away, keeping knees slightly bent."
    ]
  },
  {
    "name": "Romanian Deadlift",
    "muscleGroup": "Legs",
    "equipment": "Barbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "hinge",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0085-wQ2c4XD.gif",
    "formCues": [
      "Stand with feet hip-width, soft bend in knees.",
      "Hinge at hips, pushing glutes backward.",
      "Lower barbell along shins, keeping back flat.",
      "Squeeze glutes to stand back up."
    ]
  },
  {
    "name": "Lying Leg Curl",
    "muscleGroup": "Legs",
    "equipment": "Machine",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "hinge",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0586-17lJ1kr.gif",
    "formCues": [
      "Lie face down, align knees with machine pivot.",
      "Curl heels toward your glutes.",
      "Keep your hips pressed firmly into pad.",
      "Slowly return to start position."
    ]
  },
  {
    "name": "Walking Dumbbell Lunges",
    "muscleGroup": "Legs",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12 per leg",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "squat",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0336-RRWFUcw.gif",
    "formCues": [
      "Step forward with one leg, lower hips.",
      "Keep front knee aligned with your ankle.",
      "Lower back knee until it almost touches floor.",
      "Push up, step forward with other leg."
    ]
  },
  {
    "name": "Dumbbell Bicep Curl",
    "muscleGroup": "Arms",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "curl",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0294-NbVPDMW.gif",
    "formCues": [
      "Keep elbows close to your torso.",
      "Curl the weights while contracting biceps.",
      "Avoid swinging your back or shoulders.",
      "Lower down slowly to full extension."
    ]
  },
  {
    "name": "Dumbbell Hammer Curl",
    "muscleGroup": "Arms",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "curl",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0313-slDvUAU.gif",
    "formCues": [
      "Hold dumbbells with palms facing each other.",
      "Curl weights up, keeping elbows tucked.",
      "Squeeze biceps at the top of motion.",
      "Lower weights back down with control."
    ]
  },
  {
    "name": "Tricep Overhead Extension",
    "muscleGroup": "Arms",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "press",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/2188-kont8Ut.gif",
    "formCues": [
      "Sit or stand, hold dumbbell overhead with both hands.",
      "Lower weight behind your head by bending elbows.",
      "Keep upper arms vertical and close to ears.",
      "Extend elbows to push weight back up."
    ]
  },
  {
    "name": "Tricep Rope Pushdown",
    "muscleGroup": "Arms",
    "equipment": "Cable",
    "setsGuidance": 3,
    "repsGuidance": "12-15",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0200-dU605di.gif",
    "formCues": [
      "Stand facing pulley, keep elbows tucked to sides.",
      "Push rope down until arms are fully extended.",
      "Squeeze triceps at bottom, flare rope ends.",
      "Return to start slowly, keeping elbows locked."
    ]
  },
  {
    "name": "Plank",
    "muscleGroup": "Core",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "30-60s",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "core",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/2135-VBAWRPG.gif",
    "formCues": [
      "Keep body in a straight line head to heels.",
      "Engage core, glutes, and thighs.",
      "Don't let hips sag or push up.",
      "Breathe steadily and hold."
    ]
  },
  {
    "name": "Hanging Leg Raise",
    "muscleGroup": "Core",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "12-15",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "core",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0472-I3tsCnC.gif",
    "formCues": [
      "Hang from pull-up bar with straight arms.",
      "Raise your legs to a 90-degree angle.",
      "Keep motion controlled, avoid swinging body.",
      "Lower legs slowly back to start position."
    ]
  },
  {
    "name": "Russian Twist",
    "muscleGroup": "Core",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "15-20",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "core",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0687-XVDdcoj.gif",
    "formCues": [
      "Sit with knees bent, lean back slightly.",
      "Raise feet off the floor to balance on tailbone.",
      "Twist torso side to side, touching floor.",
      "Keep core engaged throughout movement."
    ]
  },
  {
    "name": "Burpees",
    "muscleGroup": "Cardio",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "cardio",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/1160-dK9394r.gif",
    "formCues": [
      "Drop into a squat, place hands on floor.",
      "Jump feet back into a push-up position.",
      "Perform a push-up, jump feet forward.",
      "Explode upwards into a jump, hands overhead."
    ]
  },
  {
    "name": "Treadmill Interval Run",
    "muscleGroup": "Cardio",
    "equipment": "Machine",
    "setsGuidance": 1,
    "repsGuidance": "15-20 mins",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "cardio",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/3666-rjiM4L3.gif",
    "formCues": [
      "Warm up with a light jog first.",
      "Sprint at high intensity for interval duration.",
      "Recover with slow walk or jog.",
      "Maintain straight running posture, pump arms."
    ]
  }
];

const fs = require('fs');
const path = require('path');

const seedExercises = async () => {
  try {
    console.log('Seeding/updating exercise library with verified GIF URLs...');
    for (const exercise of defaultExercises) {
      await Exercise.findOneAndUpdate(
        { name: exercise.name },
        { $set: exercise },
        { upsert: true, new: true }
      );
    }

    const expandedPath = path.join(__dirname, 'expandedExercises.json');
    if (fs.existsSync(expandedPath)) {
      const expandedExercises = JSON.parse(fs.readFileSync(expandedPath, 'utf8'));
      for (const exercise of expandedExercises) {
        await Exercise.findOneAndUpdate(
          { name: exercise.name },
          { $set: exercise },
          { upsert: true, new: true }
        );
      }
    }

    console.log('Exercise library successfully seeded and updated with verified GIF URLs!');
  } catch (error) {
    console.error('Error seeding exercise items:', error);
  }
};

module.exports = seedExercises;
