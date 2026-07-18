const { GoogleGenerativeAI } = require('@google/generative-ai');
const ChatMessage = require('../models/ChatMessage');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const WaterLog = require('../models/WaterLog');
const SleepLog = require('../models/SleepLog');
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const ProgressLog = require('../models/ProgressLog');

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

// Aggregates user logs, targets, schedules, sleep and progress data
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

  // 6. Fetch recent sleep logs (last 3 entries)
  const sleepLogs = await SleepLog.find({ user: userId }).sort({ date: -1 }).limit(3);

  // 7. Fetch recent weight logs (last 5 progress logs)
  const progressLogs = await ProgressLog.find({ user: userId }).sort({ date: -1 }).limit(5);

  return {
    profile,
    dailyLog,
    mealPlan,
    workoutPlan,
    workoutLogs,
    waterIntake,
    sleepLogs,
    progressLogs
  };
};

// Formats compiled data into a concise, token-efficient system instruction
const buildSystemInstruction = (context) => {
  const { profile, dailyLog, mealPlan, workoutPlan, workoutLogs, waterIntake, sleepLogs, progressLogs } = context;

  // Profile details
  const profileStr = `
- Name: ${profile.name || 'Athlete'}
- Goals: ${profile.fitnessGoal || 'general fitness'}
- Diet Preference: ${profile.dietPreference || 'None'}
- Age: ${profile.age || 'N/A'}, Weight: ${profile.weight || 'N/A'} kg, Height: ${profile.height || 'N/A'} cm
- Activity Level: ${profile.activityLevel || 'N/A'}, Experience Level: ${profile.experienceLevel || 'N/A'}
- Targets: Calories: ${profile.calorieGoal || 'N/A'} kcal, Water: ${profile.waterGoal || 'N/A'} ml, Sleep: ${profile.sleepGoal || 'N/A'} hours
`;

  // Nutrition
  const dailyLogStr = dailyLog ? `
- Logged Calories: ${dailyLog.totals.calories} / ${dailyLog.goals.calories} kcal
- Macros: Protein: ${dailyLog.totals.protein} / ${dailyLog.goals.protein}g, Carbs: ${dailyLog.totals.carbs} / ${dailyLog.goals.carbs}g, Fat: ${dailyLog.totals.fat} / ${dailyLog.goals.fat}g
- Tracked Foods: ${dailyLog.foods.map(f => `${f.name} (${f.calories} kcal)`).join(', ') || 'None'}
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
- Planned Totals: ${mealPlan.totals?.calories || 0} kcal (P: ${mealPlan.totals?.protein}g, C: ${mealPlan.totals?.carbs}g, F: ${mealPlan.totals?.fat}g)
`;
  }

  // Workouts
  const workoutStr = `
- Weekly Split: Mon: ${workoutPlan?.weekSplit?.monday?.type || 'Rest'}, Tue: ${workoutPlan?.weekSplit?.tuesday?.type || 'Rest'}, Wed: ${workoutPlan?.weekSplit?.wednesday?.type || 'Rest'}, Thu: ${workoutPlan?.weekSplit?.thursday?.type || 'Rest'}, Fri: ${workoutPlan?.weekSplit?.friday?.type || 'Rest'}, Sat: ${workoutPlan?.weekSplit?.saturday?.type || 'Rest'}, Sun: ${workoutPlan?.weekSplit?.sunday?.type || 'Rest'}
- Recent Completions: ${workoutLogs.map(w => `${new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: Completed ${w.workoutType}`).join(', ') || 'None'}
`;

  // Water, Sleep, Progress Weight Logs
  const waterStr = `- Water Logged Today: ${waterIntake} ml / ${profile.waterGoal || 3000} ml`;
  const sleepStr = `- Recent Sleep Logs: ${sleepLogs.map(s => `${s.date}: ${s.hoursSlept} hrs (Quality ${s.quality}/5)`).join(', ') || 'None'}`;
  const weightStr = `- Recent Weight Logs: ${progressLogs.map(p => `${new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${p.weight} kg`).join(', ') || 'None'}`;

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

[Sleep Status]
${sleepStr}

[Weight logs]
${weightStr}

---
CRITICAL LANGUAGE INSTRUCTION — MUST FOLLOW:
Detect the language/dialect of the user's LATEST message and reply ONLY in that same language. Never default to English unless the user wrote in English.

Language guide:
- User writes in Hindi script (Devanagari, e.g. "मुझे वजन कम करना है") → Reply in natural conversational Hindi.
- User writes in Punjabi script (Gurmukhi, e.g. "ਮੈਨੂੰ ਡਾਇਟ ਦੱਸੋ") → Reply in natural conversational Punjabi.
- User writes in Hinglish (Roman-script Hindi, e.g. "Mujhe diet batao", "Kya khana chahiye") → Reply in natural conversational Hinglish.
- User writes in Punjlish (Roman-script Punjabi, e.g. "Mainu diet dasso", "menu muscle gain layi ki khana chahida", "Kal gym nahi gaya si") → Reply in natural conversational Punjlish.
- User writes in English → Reply in English.
- User mixes languages (e.g. "I had rajma chawal today, kinne calories hongiyan?") → Match that exact mixed style.

Punjlish detection cues — if the user message contains words like: mainu, menu, tenu, tuhanu, dasso, chahida, ni, si, layi, hun, karda, kardi, gaya, aa, naal, kara, vadh, ghat, kinne, honge, honi, labh, takleef, kha, khanda, pee, peenda, ja, janda, hou, hunda, ohi, ehe, banda, bande — treat it as Punjlish and reply in the same Punjlish style.

Do NOT translate user messages. Do NOT add English alongside the reply unless the user themselves mixed English. Respond the way a friendly Punjabi or Hindi-speaking Indian gym trainer would naturally speak to a client.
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
Highlights can celebrate streaks or water targets met, or warn about missed targets (e.g. low hydration, missed sleep).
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
    const systemInstruction = buildSystemInstruction(context);

    // 4. Initialize Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      systemInstruction: systemInstruction
    });

    // 5. Query chat
    const chat = model.startChat({ history });
    const result = await chat.sendMessage(message);
    const replyText = result.response.text();

    // 6. Save model response to database
    const coachMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'model',
      content: replyText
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

    const prompt = `Identify the food(s) in this image and estimate their calorie and macronutrient content.
Format your response strictly as a JSON object with the following fields:
{
  "confidence": number (a score between 0 and 1 indicating how confident you are that this is a food item),
  "foodName": string (identified food name(s), e.g. "Idli with Sambar"),
  "servingSize": string (estimated serving size, e.g. "2 pieces with 1 bowl"),
  "calories": number (estimated calories in kcal),
  "protein": number (estimated protein in grams),
  "carbs": number (estimated carbs in grams),
  "fat": number (estimated fat in grams),
  "message": string (if confidence is low, explain why, e.g., "The image is too blurry to identify any food.")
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

    // 2. Save model response with analysis data
    const coachMsg = await ChatMessage.create({
      user: req.user.id,
      conversation: activeConversationId,
      role: 'model',
      content: analysis.confidence >= 0.5 
        ? `Identified food: ${analysis.foodName} (${analysis.calories} kcal)`
        : `Could not identify food: ${analysis.message || 'Image does not contain recognizable food.'}`,
      imageAnalysis: {
        foodName: analysis.foodName || '',
        servingSize: analysis.servingSize || '',
        calories: Number(analysis.calories) || 0,
        protein: Number(analysis.protein) || 0,
        carbs: Number(analysis.carbs) || 0,
        fat: Number(analysis.fat) || 0,
        confidence: Number(analysis.confidence) || 0,
        message: analysis.message || '',
        isLogged: false
      }
    });

    // Update conversation title if default 'New Chat'
    const messageCount = await ChatMessage.countDocuments({ conversation: activeConversationId });
    if (messageCount <= 2) {
      const conv = await Conversation.findById(activeConversationId);
      if (conv && conv.title === 'New Chat') {
        conv.title = analysis.confidence >= 0.5 ? analysis.foodName : 'Food Photo Analysis';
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

// @desc    Mark a chat message's food analysis as logged
// @route   PUT /api/ai-coach/chat/item/:messageId/logged
// @access  Private
const markMessageAsLogged = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const msg = await ChatMessage.findOneAndUpdate(
      { _id: messageId, user: req.user.id },
      { $set: { 'imageAnalysis.isLogged': true } },
      { new: true }
    );
    if (!msg) {
      return res.status(404).json({ success: false, error: 'Chat message not found' });
    }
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
