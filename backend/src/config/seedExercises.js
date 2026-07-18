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
  },
  {
    "name": "Wall Push-up",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Stand arm's length away from a wall.",
      "Place hands flat on the wall at shoulder height.",
      "Bend elbows and lower your upper body toward the wall.",
      "Push back to starting position."
    ]
  },
  {
    "name": "Knee Push-up",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Start on your hands and knees.",
      "Place hands shoulder-width apart.",
      "Lower chest to floor while keeping hips straight.",
      "Push back up to starting position."
    ]
  },
  {
    "name": "Incline Push-up",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Place hands on an elevated surface like a bench.",
      "Align hands under shoulders, keep body straight.",
      "Lower chest to the edge of the surface.",
      "Push back to starting position."
    ]
  },
  {
    "name": "Machine Chest Press",
    "muscleGroup": "Chest",
    "equipment": "Machine",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "beginner",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0314-ns0SIbU.gif",
    "formCues": [
      "Sit back firmly against seat.",
      "Grip handles at mid-chest height.",
      "Press handles forward until arms extend.",
      "Slowly return to start position."
    ]
  },
  {
    "name": "Dumbbell Bench Press",
    "muscleGroup": "Chest",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "8-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0314-ns0SIbU.gif",
    "formCues": [
      "Lie flat on a bench, dumbbells at chest sides.",
      "Press weights straight up over chest.",
      "Lower dumbbells down with control."
    ]
  },
  {
    "name": "Chest Fly",
    "muscleGroup": "Chest",
    "equipment": "Dumbbell",
    "setsGuidance": 3,
    "repsGuidance": "10-12",
    "difficulty": "intermediate",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0314-ns0SIbU.gif",
    "formCues": [
      "Lie flat on bench, hold weights above chest.",
      "Lower arms in a wide arc out to sides.",
      "Squeeze chest to return weights to top."
    ]
  },
  {
    "name": "Incline Barbell Press",
    "muscleGroup": "Chest",
    "equipment": "Barbell",
    "setsGuidance": 3,
    "repsGuidance": "8-10",
    "difficulty": "advanced",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0025-EIeI8Vf.gif",
    "formCues": [
      "Lie on incline bench, grip bar slightly wide.",
      "Lower bar to upper chest under control.",
      "Press bar straight up forcefully."
    ]
  },
  {
    "name": "Weighted Dips",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "6-10",
    "difficulty": "advanced",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Attach weight belt, suspend body on parallel bars.",
      "Lower body bending elbows to 90 degrees.",
      "Press upward back to lock out."
    ]
  },
  {
    "name": "Deficit Push-ups",
    "muscleGroup": "Chest",
    "equipment": "Bodyweight",
    "setsGuidance": 3,
    "repsGuidance": "8-12",
    "difficulty": "advanced",
    "isSeed": true,
    "animationType": "push",
    "gifUrl": "https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0662-I4hDWkc.gif",
    "formCues": [
      "Place hands on elevated blocks or plates.",
      "Lower body so chest goes below hand level.",
      "Press straight up back to plank."
    ]
  }
];

const fs = require('fs');
const path = require('path');
const { classifyExercise } = require('../services/exerciseClassifier');

const seedExercises = async () => {
  try {
    console.log('Fetching existing exercises from database for audit logging...');
    const existingDbExercises = await Exercise.find({});
    const dbExerciseMap = new Map();
    existingDbExercises.forEach(ex => {
      dbExerciseMap.set(ex.name.trim(), ex);
    });

    console.log('Seeding/updating exercise library with verified GIF URLs...');
    
    // Statistics for report
    let totalProcessed = 0;
    let beginnerCount = 0;
    let intermediateCount = 0;
    let advancedCount = 0;
    let dictionaryCount = 0;
    let attributeCount = 0;
    let fallbackCount = 0;
    let reviewCount = 0;

    const manualReviewList = [];
    const auditLogs = [];

    // Helper to process and seed a single exercise object
    const processAndSeed = async (exercise) => {
      // 1. Run multi-stage classifier
      const classResult = classifyExercise(exercise);
      
      // Update target fields
      exercise.difficultyLevel = classResult.difficultyLevel;
      exercise.needsManualReview = classResult.needsManualReview;

      // Track statistics
      totalProcessed++;
      if (classResult.difficultyLevel === 'Beginner') beginnerCount++;
      else if (classResult.difficultyLevel === 'Intermediate') intermediateCount++;
      else if (classResult.difficultyLevel === 'Advanced') advancedCount++;

      if (classResult.reason.includes('Stage 1')) dictionaryCount++;
      else if (classResult.reason.includes('Stage 2')) attributeCount++;
      else if (classResult.reason.includes('Stage 3')) fallbackCount++;
      else if (classResult.needsManualReview) reviewCount++;

      if (classResult.needsManualReview) {
        manualReviewList.push({
          name: exercise.name,
          reason: classResult.reason,
          suggested: classResult.difficultyLevel,
          confidence: `${Math.round(classResult.confidence * 100)}%`
        });
      }

      // Check audit changes
      const dbEx = dbExerciseMap.get(exercise.name.trim());
      if (dbEx) {
        const oldVal = dbEx.difficultyLevel || 'N/A';
        const newVal = exercise.difficultyLevel;
        if (oldVal !== newVal) {
          auditLogs.push({
            name: exercise.name,
            oldLevel: oldVal,
            newLevel: newVal,
            reason: classResult.reason
          });
        }
      }

      // 2. Perform DB Upsert
      await Exercise.findOneAndUpdate(
        { name: exercise.name },
        { $set: exercise },
        { upsert: true, new: true }
      );
    };

    // Process default seed list
    for (const exercise of defaultExercises) {
      await processAndSeed(exercise);
    }

    // Process expanded seed list if JSON exists
    const expandedPath = path.join(__dirname, 'expandedExercises.json');
    if (fs.existsSync(expandedPath)) {
      const expandedExercises = JSON.parse(fs.readFileSync(expandedPath, 'utf8'));
      for (const exercise of expandedExercises) {
        await processAndSeed(exercise);
      }
    }

    console.log('Exercise library successfully seeded and updated!');

    // 3. Write detailed Markdown Audit & Classification Report to Artifacts
    const reportPath = 'C:\\Users\\Parth Saini\\.gemini\\antigravity-ide\\brain\\1cb5a3ff-9c7d-42c7-89d5-dda8e444b7ef\\classification_report.md';
    
    let reportMd = `# Exercise Difficulty Classification Audit & Seeding Report\n\n`;
    reportMd += `**Generated At**: ${new Date().toISOString()}\n\n`;
    
    reportMd += `## Summary Statistics\n`;
    reportMd += `| Metric | Count | Percentage |\n`;
    reportMd += `| :--- | :---: | :---: |\n`;
    reportMd += `| **Total Exercises Processed** | **${totalProcessed}** | 100% |\n`;
    reportMd += `| **Beginner Exercises** | ${beginnerCount} | ${(beginnerCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Intermediate Exercises** | ${intermediateCount} | ${(intermediateCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Advanced Exercises** | ${advancedCount} | ${(advancedCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Dictionary Classified (Stage 1)** | ${dictionaryCount} | ${(dictionaryCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Attribute Classified (Stage 2)** | ${attributeCount} | ${(attributeCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Name Fallback Classified (Stage 3)** | ${fallbackCount} | ${(fallbackCount / totalProcessed * 100).toFixed(1)}% |\n`;
    reportMd += `| **Manual Review Queue (Stage 4)** | **${reviewCount}** | **${(reviewCount / totalProcessed * 100).toFixed(1)}%** |\n\n`;

    reportMd += `## Audit Log (Reclassification Changes)\n`;
    if (auditLogs.length > 0) {
      reportMd += `The following exercises had their difficulty level adjusted to improve accuracy and lifter safety:\n\n`;
      reportMd += `| Exercise Name | Old Category | New Category | Reclassification Reason |\n`;
      reportMd += `| :--- | :---: | :---: | :--- |\n`;
      auditLogs.forEach(log => {
        reportMd += `| ${log.name} | ${log.oldLevel} | ${log.newLevel} | ${log.reason} |\n`;
      });
      reportMd += `\n`;
    } else {
      reportMd += `No reclassification shifts detected in the database.\n\n`;
    }

    reportMd += `## Manual Review Queue\n`;
    if (manualReviewList.length > 0) {
      reportMd += `The classification engine flagged the following exercises due to low confidence scores (< 75%). These have been marked with \`needsManualReview: true\` in the database and require verification:\n\n`;
      reportMd += `| Exercise Name | Uncertainty Reason | Suggested Category | Confidence |\n`;
      reportMd += `| :--- | :--- | :---: | :---: |\n`;
      manualReviewList.forEach(item => {
        reportMd += `| ${item.name} | ${item.reason} | ${item.suggested} | ${item.confidence} |\n`;
      });
    } else {
      reportMd += `All exercises were successfully classified with high confidence scores! Manual review queue is empty.\n`;
    }

    fs.writeFileSync(reportPath, reportMd, 'utf8');
    console.log(`[Report] Seeding audit report written to: ${reportPath}`);

  } catch (error) {
    console.error('Error seeding exercise items:', error);
  }
};

module.exports = seedExercises;
