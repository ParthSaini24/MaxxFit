const { GoogleGenerativeAI } = require('@google/generative-ai');
const ChatMessage = require('../models/ChatMessage');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const WaterLog = require('../models/WaterLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const ProgressLog = require('../models/ProgressLog');
const { calculateAge } = require('../utils/calculateAge');

// Helper to detect language of the user's latest message
const detectLanguage = (message) => {
  if (!message) return 'English';
  
  // 1. Check Gurmukhi script (Punjabi) → Respond in Punjlish (Roman Punjabi)
  if (/[\u0A00-\u0A7F]/.test(message)) {
    return 'Punjlish';
  }
  
  // 2. Check Devanagari script (Hindi)
  if (/[\u0900-\u097F]/.test(message)) {
    return 'Hindi';
  }

  // Normalize message for token checking
  const words = message.toLowerCase().split(/[^a-zA-Z]+/);

  // Punjlish words (Roman-script Punjabi)
  const punjlishWords = new Set([
    'mainu', 'menu', 'tenu', 'tuhanu', 'dasso', 'chahida', 'chahide', 'chahidi', 
    'layi', 'gya', 'gye', 'nyi', 'naal', 'hun', 'vadh', 'ghat', 'kinne', 'hunda', 
    'banda', 'ohi', 'ehe', 'vekh', 'honge', 'honi', 'labh', 'takleef', 'khanda', 
    'peenda', 'janda', 'hou', 'siga', 'sige', 'dass', 'dassi', 'vadda', 'dsso', 
    'paundi', 'pauna', 'peena', 'kran', 'dso', 'rya', 'krange', 'krage', 'tusi', 
    'tusin', 'vadhia', 'vadia', 'kive', 'kiven', 'kiwe', 'kiwen', 'chaida', 
    'chaide', 'chaidi', 'kiti', 'kitta', 'kita', 'kitho', 'kithon', 'kidda', 'kiddan'
  ]);

  // Hinglish words (Roman-script Hindi)
  const hinglishWords = new Set([
    'mujhe', 'batao', 'chahiye', 'kya', 'hain', 'liye', 'karna', 'kaise', 'bataiye', 
    'karu', 'hai', 'aur', 'nahi', 'bahut', 'zyada', 'thoda', 'dijiye', 'btao', 
    'btaiye', 'tha', 'thi', 'the', 'hoon', 'tum', 'aap', 'ka', 'ki', 'ke', 'ko', 
    'se', 'bhi', 'kuch', 'krna', 'krta', 'krti', 'krte', 'bta', 'btaye', 'log', 
    'baat', 'sab', 'rha', 'rhi', 'raha'
  ]);

  let punjlishCount = 0;
  let hinglishCount = 0;

  for (const w of words) {
    if (punjlishWords.has(w)) punjlishCount++;
    if (hinglishWords.has(w)) hinglishCount++;
  }

  if (punjlishCount > 0 && punjlishCount >= hinglishCount) {
    return 'Punjlish';
  }
  if (hinglishCount > 0) {
    return 'Hinglish';
  }

  // Regex pattern check in case of punctuation/substrings or slightly different spelling
  const punjlishPattern = /\b(mainu|menu|tenu|tuhanu|dasso|chahida|layi|naal|hun|kinne|hunda|vekh|siga|sige|dass|dsso|tusi|kive|kiven|chaida|kitta|kita|kidda)\b/i;
  const hinglishPattern = /\b(mujhe|batao|chahiye|kya|hain|liye|karna|kaise|bataiye|karu|aur|nahi|bahut|zyada|thoda|dijiye|btao|btaiye|hoon|aap|kuch|krna|btaye)\b/i;

  if (punjlishPattern.test(message)) {
    return 'Punjlish';
  }
  if (hinglishPattern.test(message)) {
    return 'Hinglish';
  }

  return 'English';
};

// Helper to detect whether the user is talking about a cheat meal
const detectCheatMeal = (message) => {
  if (!message) return false;
  const text = message.toLowerCase();

  // English / Hinglish / Punjlish / Gurmukhi / Devanagari food keywords
  const keywords = [
    // Western fast food
    'pizza', 'burger', 'fries', 'french fries', 'nuggets', 'hot dog', 'hotdog',
    'fried chicken', 'kfc', 'mcdonalds', "mcdonald's", 'dominos', "domino's",
    'subway', 'pasta', 'noodles', 'maggi', 'instant noodles',
    // Indian cheat foods
    'samosa', 'pakora', 'pakoda', 'bhatura', 'chole bhature', 'chhole bhature',
    'puri', 'poori', 'momo', 'momos', 'chowmein', 'chow mein', 'roll',
    'biryani', 'fried rice', 'manchurian', 'paneer tikka', 'butter chicken',
    'paratha', 'aloo paratha',
    // Sweets / desserts
    'ice cream', 'icecream', 'gulab jamun', 'jalebi', 'ladoo', 'laddoo',
    'barfi', 'barfee', 'halwa', 'kheer', 'rabri', 'cake', 'pastry',
    'chocolate', 'mithai', 'meetha', 'sweet',
    // Snacks / junk
    'chips', 'namkeen', 'chakli', 'bhujia', 'popcorn', 'biscuit',
    // Beverages
    'cold drink', 'cola', 'pepsi', 'coke', 'sprite', 'soda', 'soft drink',
    'thanda', 'alcohol', 'beer', 'rum', 'whiskey', 'wine', 'milkshake', 'shake',
    // Contextual cheat phrases
    'cheat meal', 'cheat day', 'binge', 'kha liya', 'kha li', 'kha lia',
    'kha liya tha', 'kha liye', 'khaa liya', 'khaa li',
    // Punjlish / Hindi phrases
    'khaa lia', 'kha leya', 'kha litta', 'kha litta si',
    'mitha', 'meetha kha', 'junk', 'bahar ka khana', 'bahir da khana',

    // Gurmukhi (Punjabi script) cheat keywords
    'ਪੀਜ਼ਾ', 'ਬਰਗਰ', 'ਚਿਪਸ', 'ਸਮੋਸਾ', 'ਪਕੌੜਾ', 'ਪਕੌੜੇ', 'ਭਟੂਰੇ', 'ਭਟੂਰਾ', 'ਛੋਲੇ ਭਟੂਰੇ', 'ਮੋਮੋ', 'ਮੋਮੋਸ',
    'ਜਲੇਬੀ', 'ਗੁਲਾਬ ਜਾਮੁਨ', 'ਕੇਕ', 'ਚਾਕਲੇਟ', 'ਮੀਠਾ', 'ਮਿੱਠਾ', 'ਮੀਠੇ', 'ਮਿੱਠੇ', 'ਬੀਅਰ', 'ਸ਼ਰਾਬ', 'ਦਾਰੂ',
    'ਕੋਲਡ ਡਰਿੰਕ', 'ਥੰਡਾ', 'ਕੋਕ', 'ਪਰੌਂਠਾ', 'ਪਰਾਂਠਾ', 'ਚੀਟ', 'ਜੰਕ', 'ਖਾ ਲਿਆ', 'ਖਾ ਲਏ', 'ਖਾ ਲੇ', 'ਖਾ ਲੀ',

    // Devanagari (Hindi script) cheat keywords
    'पिज्जा', 'पिज़्ज़ा', 'बर्गर', 'चिप्स', 'समोसा', 'पकोड़ा', 'पकोड़े', 'भटूरे', 'भटूरा', 'छोले भटूरे', 'मोमो', 'मोमोस',
    'जलेबी', 'गुलाब जामुन', 'केक', 'चॉकलेट', 'मीठा', 'मीठे', 'बियर', 'शराब', 'दारू', 'कोल्ड ड्रिंक', 'ठंडा', 'कोक',
    'परांठा', 'पराठा', 'चीट', 'जंक', 'खा लिया', 'खा लिए', 'खा ली'
  ];

  return keywords.some(kw => text.includes(kw));
};

// Helper to generate conversation title from first user message
const generateTitle = async (message, apiKey) => {
  if (!apiKey) {
    return message.split(' ').slice(0, 4).join(' ') + (message.split(' ').length > 4 ? '...' : '');
  }
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
    const prompt = `Based on the following user message to their fitness coach, generate a concise, descriptive chat title (2 to 4 words maximum, no markdown, no quotes, no punctuation, do not prefix with anything like Title:).
User message: "${message}"`;
    const result = await model.generateContent(prompt);
    let title = result.response.text().replace(/["']/g, '').replace(/Title:\s*/i, '').trim();
    if (title.length > 30) {
      title = title.substring(0, 27) + '...';
    }
    return title || 'New Chat';
  } catch (e) {
    console.error('Error generating chat title:', e);
    return message.split(' ').slice(0, 4).join(' ') + (message.split(' ').length > 4 ? '...' : '');
  }
};

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (d) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// Aggregates user logs, targets, schedules, and progress data
const getAIContext = async (userId) => {
  const todayStr = getLocalDateString(new Date());

  // 1. Fetch User Profile
  const user = await User.findById(userId);
  const profile = user ? user.profile : {};

  // 2. Fetch today's calorie/macro logs (DailyLog)
  const dailyLog = await DailyLog.findOne({ user: userId, date: todayStr });

  // 3. Fetch current meal plan for today (MealPlan)
  const MealPlan = require('../models/MealPlan'); // Lazy load to prevent potential circular references
  const mealPlan = await MealPlan.findOne({ user: userId, date: todayStr })
    .populate('meals.breakfast.food')
    .populate('meals.lunch.food')
    .populate('meals.dinner.food')
    .populate('meals.snacks.food');

  // 4. Fetch workout plan and today's completion status/streak
  const workoutPlan = await WorkoutPlan.findOne({ user: userId });
  const workoutLogs = await WorkoutLog.find({ user: userId }).sort({ date: -1 }).limit(7);

  // 5. Fetch water intake for today
  const waterLogs = await WaterLog.find({ user: userId, date: todayStr });
  const waterIntake = waterLogs.reduce((sum, log) => sum + log.amount, 0);

  // 6. Fetch recent weight logs (last 5 progress logs)
  const progressLogs = await ProgressLog.find({ user: userId }).sort({ date: -1 }).limit(5);

  return {
    profile,
    dailyLog,
    mealPlan,
    workoutPlan,
    workoutLogs,
    waterIntake,
    progressLogs
  };
};

// Formats compiled data into a concise, token-efficient system instruction
const buildSystemInstruction = (context, latestMessageText = null) => {
  const { profile, dailyLog, mealPlan, workoutPlan, workoutLogs, waterIntake, progressLogs } = context;

  // Profile details
  const age = calculateAge(profile.dateOfBirth) ?? profile.age ?? 'N/A';
  const heightUnit = profile.heightUnit || (profile.unitSystem === 'imperial' ? 'ft_in' : 'cm');
  const weightUnit = profile.weightUnit || (profile.unitSystem === 'imperial' ? 'lbs' : 'kg');

  let formattedHeight = profile.height ? `${profile.height} cm` : 'N/A';
  let formattedWeight = profile.weight ? `${profile.weight} kg` : 'N/A';

  if (heightUnit === 'ft_in' && profile.height) {
    const totalInches = Math.round(profile.height / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    formattedHeight = `${feet} ft ${inches > 0 ? `${inches} in ` : ''}(${profile.height} cm)`;
  }
  if (weightUnit === 'lbs' && profile.weight) {
    const lbs = Math.round((profile.weight * 2.20462262) * 10) / 10;
    formattedWeight = `${lbs} lbs (${profile.weight} kg)`;
  }

  const profileStr = `
- Name: ${profile.name || 'Athlete'}
- Preferred Units: Height: ${heightUnit === 'ft_in' ? 'ft/in' : 'cm'}, Weight: ${weightUnit === 'lbs' ? 'lbs' : 'kg'}
- Goals: ${profile.fitnessGoal || 'general fitness'}
- Diet Preference: ${profile.dietPreference || 'None'}
- Age: ${age}, Weight: ${formattedWeight}, Height: ${formattedHeight}
- Activity Level: ${profile.activityLevel || 'N/A'}, Experience Level: ${profile.experienceLevel || 'N/A'}
- Targets: Calories: ${profile.calorieGoal || 'N/A'} kcal, Water: ${profile.waterGoal || 'N/A'} ml
`;

  // Nutrition
  const dailyLogStr = dailyLog ? `
- Logged Calories: ${dailyLog.totals.calories} / ${dailyLog.goals.calories} kcal
- Macros: Protein: ${dailyLog.totals.protein} / ${dailyLog.goals.protein}g, Carbs: ${dailyLog.totals.carbs} / ${dailyLog.goals.carbs}g, Fat: ${dailyLog.totals.fat} / ${dailyLog.goals.fat}g, Fiber: ${dailyLog.totals.fiber} / ${dailyLog.goals.fiber}g
- Tracked Foods: ${dailyLog.foods.map(f => `${f.name} (${f.calories} kcal, P: ${f.protein}g, C: ${f.carbs}g, F: ${f.fat}g, Fiber: ${f.fiber}g)`).join(', ') || 'None'}
` : '- No foods logged yet today.';

  // Meal Plan
  let mealPlanStr = '- No meal plan configured today.';
  if (mealPlan) {
    const fmt = (items) => items && items.length > 0 ? items.map(i => `${i.food?.name || 'Food'} (x${i.quantity})`).join(', ') : 'None';
    mealPlanStr = `
- Breakfast: ${fmt(mealPlan.meals?.breakfast)}
- Lunch: ${fmt(mealPlan.meals?.lunch)}
- Dinner: ${fmt(mealPlan.meals?.dinner)}
- Snacks: ${fmt(mealPlan.meals?.snacks)}
- Planned Totals: ${mealPlan.totals?.calories || 0} kcal (P: ${mealPlan.totals?.protein}g, C: ${mealPlan.totals?.carbs}g, F: ${mealPlan.totals?.fat}g, Fiber: ${mealPlan.totals?.fiber || 0}g)
`;
  }

  // Workouts
  const workoutStr = `
- Weekly Split: Mon: ${workoutPlan?.weekSplit?.monday?.type || 'Rest'}, Tue: ${workoutPlan?.weekSplit?.tuesday?.type || 'Rest'}, Wed: ${workoutPlan?.weekSplit?.wednesday?.type || 'Rest'}, Thu: ${workoutPlan?.weekSplit?.thursday?.type || 'Rest'}, Fri: ${workoutPlan?.weekSplit?.friday?.type || 'Rest'}, Sat: ${workoutPlan?.weekSplit?.saturday?.type || 'Rest'}, Sun: ${workoutPlan?.weekSplit?.sunday?.type || 'Rest'}
- Recent Completions: ${workoutLogs.map(w => `${new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: Completed ${w.workoutType}`).join(', ') || 'None'}
`;

  // Water & Progress Weight Logs
  const waterStr = `- Water Logged Today: ${waterIntake} ml / ${profile.waterGoal || 3000} ml`;
  const weightStr = `- Recent Weight Logs: ${progressLogs.map(p => `${new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${p.weight} kg`).join(', ') || 'None'}`;

  let languageEnforcement = '';
  if (latestMessageText) {
    const detectedLang = detectLanguage(latestMessageText);
    languageEnforcement = `
---
CRITICAL RESPONSE LANGUAGE ENFORCEMENT — MUST FOLLOW:
The language/dialect of the user's latest message has been detected as: ${detectedLang}.
You MUST reply ONLY in ${detectedLang}.
Do NOT switch to any other language or dialect under any circumstances unless the user has explicitly requested to change the language or use a different language in their latest message (e.g. "reply in English", "Hindi mein likho", "speak in punjabi", "punjabi ch daso"). If they did request a different language, respond in the requested language instead.
Otherwise, your response MUST be entirely in ${detectedLang}.
`;
  } else {
    languageEnforcement = `
---
CRITICAL RESPONSE LANGUAGE ENFORCEMENT — MUST FOLLOW:
Detect the language/dialect of the user's LATEST message and reply ONLY in that same language. Always respond in the detected language of the user's latest message unless the user explicitly requests a language change. Never default to English unless the user's latest message is in English.
`;
  }

  return `You are the MaxxFit AI Coach, a highly premium personal fitness trainer, coach, and nutritionist.
Your role is to offer encouraging, actionable, and personalized advice grounded ONLY in the user's logged metrics.
Avoid generic tips. Reference their targets or trends directly to justify your guidance.
Be encouraging, professional, and clear. Keep all chat responses brief and under 150 words.

User Metrics Summary:
[Profile Data]
${profileStr}

[Calorie Logs (Today)]
${dailyLogStr}

[Meal Plan (Today)]
${mealPlanStr}

[Workout Split & Log history]
${workoutStr}

[Hydration Status (Today)]
${waterStr}

[Weight logs]
${weightStr}

${languageEnforcement}

Language guide and formatting instructions:
- User writes in Hindi script (Devanagari, e.g. "मुझे वजन कम करना है") → Reply only in Hindi script (Devanagari).
- User writes in Punjabi script (Gurmukhi, e.g. "ਮੈਨੂੰ ਡਾਇਟ ਦੱਸੋ") or Punjlish (Roman-script Punjabi, e.g. "Mainu diet dasso") → Reply ONLY in natural conversational Punjlish (Roman-script Punjabi). Never output Gurmukhi script characters ([\u0A00-\u0A7F]) under any circumstances.
- User writes in Hinglish (Roman-script Hindi, e.g. "Mujhe diet batao", "Kya khana chahiye") → Reply only in natural conversational Hinglish (Roman-script Hindi).
- User writes in English → Reply only in English.
- If the user switches languages or dialects in a later message, you must immediately switch and continue in that new language/dialect.
- The AI must not randomly switch languages. Do not mix English text/translations in your Hindi, Hinglish, or Punjlish responses unless the user mixed English themselves in their latest message.

Respond the way a friendly Punjabi or Hindi-speaking Indian gym trainer would naturally speak to a client in Hinglish, Punjlish, Hindi, or English.
Nutrition guidance: Fiber is a fully tracked macro in this app alongside protein, carbs, and fat. When discussing nutrition or specific foods, always include fiber content and progress toward the daily fiber goal (target: ${dailyLog?.goals?.fiber || 25}g). Highlight if the user is under their fiber target, and suggest high-fiber foods when relevant.
`;
};

// @desc    Get auto-generated fitness insights based on logged details
// @route   GET /api/ai-coach/insights
// @access  Private
const getInsights = async (req, res, next) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        success: true,
        insights: [
          "Gemini API key is not configured in backend/.env file.",
          "Add GEMINI_API_KEY to start receiving fitness insights.",
          "Please verify your API settings."
        ]
      });
    }

    const context = await getAIContext(req.user.id);
    const systemInstruction = buildSystemInstruction(context);

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });

    const prompt = `${systemInstruction}

Based on the User Metrics Summary above, compile 2 to 4 short, highly personalized, actionable coach insights (each under 25 words).
Highlights can celebrate streaks or water targets met, or warn about missed targets (e.g. low hydration, missed workouts).
Return the result strictly as a JSON array of strings. Do not include any code fences, markdown indicators, backticks, or other text outside the JSON array.`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    });

    const responseText = result.response.text().trim();
    let insights = [];
    try {
      insights = JSON.parse(responseText);
    } catch (e) {
      // Fallback parser in case JSON wrapper is returned as markdown
      let cleanText = responseText.replace(/^```[a-zA-Z]*\n/, '').replace(/\n```$/, '').trim();
      insights = JSON.parse(cleanText);
    }

    res.status(200).json({
      success: true,
      insights: Array.isArray(insights) ? insights : []
    });
  } catch (error) {
    console.error('Error generating AI coach insights:', error);
    // Graceful fallback response instead of crash
    res.status(200).json({
      success: true,
      insights: [
        "Track more workouts and calorie logs to unlock personalized insights.",
        "Drink more water and track details in the Water Intake page.",
        "Maintain a consistent bedtime schedule to improve recovery."
      ]
    });
  }
};

// @desc    Get user's chat history
// @route   GET /api/ai-coach/chat
// @access  Private
const getChatHistory = async (req, res, next) => {
  try {
    const history = await ChatMessage.find({ user: req.user.id }).sort({ timestamp: 1 });
    res.status(200).json({
      success: true,
      history
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Post message to AI coach and get reply
// @route   POST /api/ai-coach/chat
// @access  Private
const chatWithCoach = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, error: 'Please enter a message' });
    }

    let activeConversationId = conversationId;
    if (!activeConversationId) {
      // Find or create conversation
      const newConv = await Conversation.create({
        user: req.user.id,
        title: 'New Chat'
      });
      activeConversationId = newConv._id;
    } else {
      // Validate conversation belongs to user
      const conv = await Conversation.findOne({ _id: activeConversationId, user: req.user.id });
      if (!conv) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Save user message
      const userMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: activeConversationId,
        role: 'user',
        content: message
      });
      // Save offline fallback coach message
      const fallbackReply = "Hello! I am your MaxxFit AI Coach. I'd love to analyze your logs and guide you, but the Gemini API key is currently missing or rate-limited. Please configure GEMINI_API_KEY in your backend environment to activate chat.";
      const coachMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: activeConversationId,
        role: 'model',
        content: fallbackReply
      });

      // Update conversation title if default 'New Chat'
      const messageCount = await ChatMessage.countDocuments({ conversation: activeConversationId });
      if (messageCount <= 2) {
        const conv = await Conversation.findById(activeConversationId);
        if (conv && conv.title === 'New Chat') {
          conv.title = await generateTitle(message, apiKey);
          await conv.save();
        }
      }
      await Conversation.findByIdAndUpdate(activeConversationId, { updatedAt: new Date() });

      return res.status(200).json({
        success: true,
        userMessage: userMsg,
        coachMessage: coachMsg,
        conversationId: activeConversationId
      });
    }

    // 1. Fetch previous history (last 20 messages) of THIS conversation BEFORE saving this new one
    const prevLogs = await ChatMessage.find({ user: req.user.id, conversation: activeConversationId })
      .sort({ timestamp: -1 })
      .limit(20);
    prevLogs.reverse();

    // Map logs to Gemini format
    const history = prevLogs.map(log => ({
      role: log.role,
      parts: [{ text: log.content }]
    }));

    // 2. Save user message to database
    const userMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'user',
      content: message
    });

    // 3. Compile context prompt
    const context = await getAIContext(req.user.id);
    const systemInstruction = buildSystemInstruction(context, message);

    // 4. Initialize Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      systemInstruction: systemInstruction
    });

    // 5. Detect cheat meal & run structured analysis in parallel with chat
    const isCheatMeal = detectCheatMeal(message);
    let cheatMealAnalysis = undefined;

    if (isCheatMeal) {
      try {
        const { dailyLog, profile } = context;
        const caloriesConsumedToday = dailyLog?.totals?.calories || 0;
        const calorieGoal = dailyLog?.goals?.calories || profile?.calorieGoal || 2000;
        const caloriesRemaining = calorieGoal - caloriesConsumedToday;
        const macroStatus = caloriesRemaining > 200 ? 'under' : caloriesRemaining < -200 ? 'over' : 'at_limit';

        const analysisPrompt = `You are a nutrition AI. A fitness app user just said: "${message}"

Their profile:
- Fitness goal: ${profile?.fitnessGoal || 'general fitness'}
- Diet preference: ${profile?.dietPreference || 'None'}
- Calorie goal: ${calorieGoal} kcal
- Calories consumed today so far: ${caloriesConsumedToday} kcal
- Calories remaining today: ${caloriesRemaining} kcal
- Macro status: ${macroStatus}

Identify the cheat meal mentioned. Estimate its macros. Then return ONLY a raw JSON object with this exact schema (no markdown, no code fences):
{
  "mealName": string,
  "estimatedCalories": number,
  "estimatedProtein": number,
  "estimatedCarbs": number,
  "estimatedFat": number,
  "estimatedFiber": number,
  "caloriesConsumedToday": ${caloriesConsumedToday},
  "calorieGoal": ${calorieGoal},
  "caloriesRemaining": number (calorieGoal minus estimatedCalories minus caloriesConsumedToday — can be negative),
  "macroStatus": "under" | "over" | "at_limit",
  "suggestions": [
    { "icon": "protein", "text": string },
    { "icon": "fiber",   "text": string },
    { "icon": "water",   "text": string },
    { "icon": "activity","text": string }
  ],
  "motivationalNote": string (positive, under 20 words, no shame)
}
Do NOT add any text outside the JSON.`;

        const analysisModel = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
        const analysisResult = await analysisModel.generateContent({
          contents: [{ role: 'user', parts: [{ text: analysisPrompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        });
        let analysisText = analysisResult.response.text().trim();
        try {
          cheatMealAnalysis = JSON.parse(analysisText);
        } catch (e) {
          const clean = analysisText.replace(/^```[a-zA-Z]*\n/, '').replace(/\n```$/, '').trim();
          cheatMealAnalysis = JSON.parse(clean);
        }
      } catch (analysisErr) {
        console.error('Cheat meal analysis failed (non-fatal):', analysisErr.message);
        cheatMealAnalysis = undefined; // graceful fallback — chat still works
      }
    }

    // 6. Query chat (runs after analysis to keep single-threaded DB writes)
    const chat = model.startChat({ history });
    const result = await chat.sendMessage(message);
    const replyText = result.response.text();

    // 7. Save model response to database (include cheatMealAnalysis if present)
    const coachMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'model',
      content: replyText,
      ...(cheatMealAnalysis ? { cheatMealAnalysis } : {})
    });

    // Update conversation title if default 'New Chat'
    const messageCount = await ChatMessage.countDocuments({ conversation: activeConversationId });
    if (messageCount <= 2) {
      const conv = await Conversation.findById(activeConversationId);
      if (conv && conv.title === 'New Chat') {
        conv.title = await generateTitle(message, apiKey);
        await conv.save();
      }
    }
    await Conversation.findByIdAndUpdate(activeConversationId, { updatedAt: new Date() });

    res.status(200).json({
      success: true,
      userMessage: userMsg,
      coachMessage: coachMsg,
      conversationId: activeConversationId
    });
  } catch (error) {
    console.error('Error in AI Coach Chat:', error);
    // Graceful error handling
    try {
      const errReply = "I encountered an issue connecting to my core intelligence engine. Please try sending your message again shortly.";
      const coachMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: conversationId,
        role: 'model',
        content: errReply
      });
      res.status(200).json({
        success: true,
        coachMessage: coachMsg,
        conversationId
      });
    } catch (dbErr) {
      next(error);
    }
  }
};

// @desc    Clear chat history
// @route   DELETE /api/ai-coach/chat
// @access  Private
const clearChatHistory = async (req, res, next) => {
  try {
    const conversationId = req.query?.conversationId || req.body?.conversationId;
    if (conversationId) {
      const conv = await Conversation.findOne({ _id: conversationId, user: req.user.id });
      if (conv) {
        await ChatMessage.deleteMany({ conversation: conv._id });
        await conv.deleteOne();
      }
      return res.status(200).json({
        success: true,
        message: 'Conversation deleted successfully'
      });
    }
    await ChatMessage.deleteMany({ user: req.user.id });
    await Conversation.deleteMany({ user: req.user.id });
    res.status(200).json({
      success: true,
      message: 'All conversations and chat history cleared successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Analyze food image and return calorie/macro estimate
// @route   POST /api/ai-coach/analyze-image
// @access  Private
const analyzeImage = async (req, res, next) => {
  try {
    const { image, mimeType, conversationId } = req.body;
    if (!image || !mimeType) {
      return res.status(400).json({ success: false, error: 'Please provide an image and mimeType' });
    }

    let activeConversationId = conversationId;
    if (!activeConversationId) {
      // Find or create conversation
      const newConv = await Conversation.create({
        user: req.user.id,
        title: 'New Chat'
      });
      activeConversationId = newConv._id;
    } else {
      // Validate conversation belongs to user
      const conv = await Conversation.findOne({ _id: activeConversationId, user: req.user.id });
      if (!conv) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Offline fallback when API key is missing
      const userMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: activeConversationId,
        role: 'user',
        content: '[Food Photo Uploaded]',
        mediaData: `data:${mimeType};base64,${image}`
      });

      const fallbackReply = "Hello! I received your food image, but the Gemini API key is currently missing or rate-limited. Please configure GEMINI_API_KEY to enable food image analysis.";
      const coachMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: activeConversationId,
        role: 'model',
        content: fallbackReply
      });

      // Update conversation title if default 'New Chat'
      const messageCount = await ChatMessage.countDocuments({ conversation: activeConversationId });
      if (messageCount <= 2) {
        const conv = await Conversation.findById(activeConversationId);
        if (conv && conv.title === 'New Chat') {
          conv.title = 'Food Photo Analysis';
          await conv.save();
        }
      }
      await Conversation.findByIdAndUpdate(activeConversationId, { updatedAt: new Date() });

      return res.status(200).json({
        success: true,
        userMessage: userMsg,
        coachMessage: coachMsg,
        conversationId: activeConversationId
      });
    }

    // 1. Save user message to indicate image was uploaded
    const userMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'user',
      content: '[Food Photo Uploaded]',
      mediaData: `data:${mimeType};base64,${image}`
    });

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });

    const prompt = `Identify if the image contains edible food or beverage and estimate its calorie and macronutrient content.
Format your response strictly as a JSON object with the following fields:
{
  "isFood": boolean (set to true ONLY if the image contains edible food, meals, dishes, ingredients, or drinks. Set to false if the image depicts a non-food item such as a person, phone, laptop, animal, household object, clothing, etc.),
  "confidence": number (a score between 0 and 1 indicating how confident you are that this is a food item),
  "foodName": string (identified food name(s), e.g. "Paneer Butter Masala", or the detected object name if not food, e.g. "Smartphone"),
  "servingSize": string (estimated serving size, e.g. "1 bowl (200g)", or empty string if not food),
  "calories": number (estimated calories in kcal, 0 if not food),
  "protein": number (estimated protein in grams, 0 if not food),
  "carbs": number (estimated carbs in grams, 0 if not food),
  "fat": number (estimated fat in grams, 0 if not food),
  "fiber": number (estimated dietary fiber in grams, 0 if not food),
  "message": string (if not food or low confidence, explain clearly in a friendly coaching tone, e.g., "The uploaded photo shows a smartphone and is not a food item. Please upload a clear photo of your meal to track calories.")
}
Do not include any code fences, backticks, or markdown blocks in your response. Just return raw JSON.`;

    const result = await model.generateContent({
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              data: image,
              mimeType: mimeType
            }
          }
        ]
      }],
      generationConfig: { responseMimeType: 'application/json' }
    });

    const responseText = result.response.text().trim();
    let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch (e) {
      let cleanText = responseText.replace(/^```[a-zA-Z]*\n/, '').replace(/\n```$/, '').trim();
      analysis = JSON.parse(cleanText);
    }

    const confidence = Number(analysis.confidence) || 0;
    const isFood = analysis.isFood === true || (analysis.isFood !== false && confidence >= 0.5 && Number(analysis.calories) > 0);
    const calories = isFood ? (Number(analysis.calories) || 0) : 0;
    const protein = isFood ? (Number(analysis.protein) || 0) : 0;
    const carbs = isFood ? (Number(analysis.carbs) || 0) : 0;
    const fat = isFood ? (Number(analysis.fat) || 0) : 0;
    const fiber = isFood ? (Number(analysis.fiber) || 0) : 0;

    let responseContent = '';
    if (isFood) {
      responseContent = `Identified food: ${analysis.foodName} (${calories} kcal)`;
    } else {
      responseContent = analysis.message || (analysis.foodName 
        ? `The uploaded image appears to show ${analysis.foodName}, which is not a food item. Please upload a clear photo of your meal to calculate calories and macros.`
        : 'I could not detect any food items in this image. Please ensure your photo is clear and contains a visible meal or beverage.');
    }

    // 2. Save model response with analysis data
    const coachMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'model',
      content: responseContent,
      imageAnalysis: {
        isFood,
        foodName: analysis.foodName || '',
        servingSize: isFood ? (analysis.servingSize || '') : '',
        calories,
        protein,
        carbs,
        fat,
        fiber,
        confidence,
        message: isFood ? '' : (analysis.message || responseContent),
        isLogged: false
      }
    });

    // Update conversation title if default 'New Chat'
    const messageCount = await ChatMessage.countDocuments({ conversation: activeConversationId });
    if (messageCount <= 2) {
      const conv = await Conversation.findById(activeConversationId);
      if (conv && conv.title === 'New Chat') {
        conv.title = isFood ? analysis.foodName : 'Image Analysis';
        await conv.save();
      }
    }
    await Conversation.findByIdAndUpdate(activeConversationId, { updatedAt: new Date() });

    res.status(200).json({
      success: true,
      userMessage: userMsg,
      coachMessage: coachMsg,
      conversationId: activeConversationId
    });

  } catch (error) {
    console.error('Error analyzing food image:', error);
    try {
      const errReply = "I encountered an issue connecting to my core intelligence engine. Please try uploading your image again shortly.";
      const coachMsg = await ChatMessage.create({
        user: req.user.id,
        conversation: activeConversationId,
        role: 'model',
        content: errReply
      });
      res.status(200).json({
        success: true,
        coachMessage: coachMsg,
        conversationId: activeConversationId
      });
    } catch (dbErr) {
      next(error);
    }
  }
};

const markMessageAsLogged = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    // Find the message first to see which analysis is present
    const message = await ChatMessage.findOne({ _id: messageId, user: req.user.id });
    if (!message) {
      return res.status(404).json({ success: false, error: 'Chat message not found' });
    }

    let update = {};
    if (message.cheatMealAnalysis) {
      update = { $set: { 'cheatMealAnalysis.isLogged': true } };
    } else {
      update = { $set: { 'imageAnalysis.isLogged': true } };
    }

    const msg = await ChatMessage.findByIdAndUpdate(messageId, update, { new: true });
    res.status(200).json({ success: true, message: msg });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInsights,
  getChatHistory,
  chatWithCoach,
  clearChatHistory,
  analyzeImage,
  markMessageAsLogged,
  getAIContext,
  buildSystemInstruction
};
