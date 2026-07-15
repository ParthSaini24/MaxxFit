import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, AlertCircle, CheckCircle2, MessageSquare, X } from 'lucide-react';
import api from '../services/api';

const VoiceAssistant = () => {
  const navigate = useNavigate();
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  
  // Toast notifications state
  const [toast, setToast] = useState(null); 

  // Refs to prevent state updates on unmounted component
  const isMounted = useRef(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    isMounted.current = true;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (!isMounted.current) return;
      setIsListening(true);
      showToast('info', 'Listening...', 'Say a command like "go to dashboard" or "log 500ml water".');
    };

    rec.onend = () => {
      if (!isMounted.current) return;
      setIsListening(false);
    };

    rec.onerror = (event) => {
      if (!isMounted.current) return;
      setIsListening(false);
      if (event.error === 'not-allowed') {
        showToast('error', 'Microphone blocked', 'Please enable microphone access in your browser settings to use voice commands.');
      } else if (event.error === 'no-speech') {
        showToast('info', 'No speech detected', 'Listening timed out. Please try again.');
      } else {
        console.error('Speech recognition error:', event.error);
        showToast('error', 'Speech recognition error', `Error: ${event.error}`);
      }
    };

    rec.onresult = async (event) => {
      if (!isMounted.current) return;
      const transcript = event.results[0][0].transcript.toLowerCase().trim();
      await parseCommand(transcript, rec);
    };

    setRecognition(rec);
    recognitionRef.current = rec;

    // Cleanup: stop speech recognition and clear listeners to avoid memory leaks
    return () => {
      isMounted.current = false;
      if (recognitionRef.current) {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        try {
          recognitionRef.current.stop();
        } catch (err) {
          // ignore already stopped
        }
      }
    };
  }, []);

  const showToast = (type, message, details = '') => {
    if (!isMounted.current) return;
    setToast({ type, message, details });
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      if (!isMounted.current) return;
      setToast(prev => {
        if (prev && prev.message === message) return null;
        return prev;
      });
    }, 5000);
  };

  const toggleListen = () => {
    if (!isSupported) {
      showToast('error', 'Browser unsupported', 'Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }
    
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } else {
      try {
        if (recognitionRef.current) {
          recognitionRef.current.start();
        }
      } catch (err) {
        console.error('Failed to start recognition:', err);
      }
    }
  };

  const getLocalDateString = (d) => {
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  const parseCommand = async (transcript, recInstance) => {
    // 1. Navigation Commands Map
    const navMatch = transcript.match(/^(?:open|go to|take me to|show me|navigate to)\s+(dashboard|calorie counter|meal plan|workout plan|water intake|sleep tracker|progress tracker|ai coach|analytics|challenges|profile|fitness twin|twin)$/i);
    
    if (navMatch) {
      const target = navMatch[1].toLowerCase();
      let path = '';
      let label = '';
      
      switch (target) {
        case 'dashboard':
          path = '/dashboard';
          label = 'Dashboard';
          break;
        case 'calorie counter':
          path = '/calculator';
          label = 'Calorie Counter';
          break;
        case 'meal plan':
          path = '/meal-plan';
          label = 'Meal Plan';
          break;
        case 'workout plan':
          path = '/workout-plan';
          label = 'Workout Plan';
          break;
        case 'water intake':
          path = '/water';
          label = 'Water Intake';
          break;
        case 'sleep tracker':
          path = '/sleep';
          label = 'Sleep Tracker';
          break;
        case 'progress tracker':
          path = '/progress';
          label = 'Progress Tracker';
          break;
        case 'ai coach':
          path = '/coach';
          label = 'AI Coach';
          break;
        case 'analytics':
          path = '/analytics';
          label = 'Analytics';
          break;
        case 'challenges':
          path = '/challenges';
          label = 'Challenges';
          break;
        case 'fitness twin':
        case 'twin':
          path = '/twin';
          label = 'Fitness Twin';
          break;
        case 'profile':
          path = '/profile';
          label = 'Profile';
          break;
        default:
          break;
      }
      
      if (path) {
        // Ensure recognition is stopped before routing
        if (recInstance) {
          try {
            recInstance.stop();
          } catch (e) {}
        }
        showToast('success', `Navigating to ${label}`, `Recognized: "${transcript}"`);
        navigate(path);
        return;
      }
    }

    // 2. Logging Command - Water (accepts log, add, drink, I drank, and optional "of" water)
    const waterMatch = transcript.match(/^(?:log|add|drink|i drank)\s+(\d+(?:\.\d+)?)\s*(ml|liters|liter|l)(?:\s+of)?\s+water$/i);
    if (waterMatch) {
      const val = parseFloat(waterMatch[1]);
      const unit = waterMatch[2].toLowerCase();
      const amount = (unit.startsWith('liter') || unit === 'l') ? val * 1000 : val;

      try {
        const res = await api.post('/water', { amount });
        if (res.data.success) {
          showToast('success', `Logged ${amount}ml water`, `Updated daily intake log. Recognized: "${transcript}"`);
          window.dispatchEvent(new CustomEvent('water-logged'));
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to log water', 'API error encountered.');
      }
      return;
    }

    // 3. Logging Command - Sleep (accepts log, add, I slept, and optional "of" sleep)
    const sleepMatch = transcript.match(/^(?:(?:log|add)\s+(\d+(?:\.\d+)?)\s*hours?(?:\s+of)?\s+sleep|i slept\s+(\d+(?:\.\d+)?)\s*hours?)$/i);
    if (sleepMatch) {
      const hours = parseFloat(sleepMatch[1] || sleepMatch[2]);

      try {
        const res = await api.post('/sleep', { hoursSlept: hours });
        if (res.data.success) {
          showToast('success', `Logged ${hours} hours sleep`, `Updated daily sleep log. Recognized: "${transcript}"`);
          window.dispatchEvent(new CustomEvent('sleep-logged'));
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to log sleep', 'API error encountered.');
      }
      return;
    }

    // 4. Logging Command - Workout Completion (accepts workout done, finished, completed)
    const workoutMatch = transcript.match(/^(?:mark\s+workout\s+complete|mark\s+today's\s+workout\s+done|workout\s+done|i\s+finished\s+my\s+workout|completed\s+today's\s+workout)$/i);
    if (workoutMatch) {
      try {
        const planRes = await api.get('/workout-plan');
        if (planRes.data.success && planRes.data.workoutPlan) {
          const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          const todayName = daysOfWeek[new Date().getDay()];
          const currentDayData = planRes.data.workoutPlan.weekSplit?.[todayName];

          if (!currentDayData || currentDayData.type === 'Rest' || !currentDayData.exercises || currentDayData.exercises.length === 0) {
            showToast('info', 'No workout scheduled today', 'Your workout plan indicates today is scheduled as a Rest Day.');
            return;
          }

          const exercisesPayload = currentDayData.exercises.map(item => ({
            name: item.exercise?.name || 'Exercise',
            sets: item.sets,
            reps: item.reps ? item.reps.toString() : '10-12',
            muscleGroup: item.exercise?.muscleGroup,
            equipment: item.exercise?.equipment
          }));

          const logRes = await api.post('/workout-log', {
            date: new Date(),
            workoutType: currentDayData.type,
            dayOfWeek: todayName,
            exercises: exercisesPayload,
            notes: 'Logged via Voice Assistant'
          });

          if (logRes.data.success) {
            showToast('success', 'Logged workout completion', `Today's split "${currentDayData.type}" marked complete. Recognized: "${transcript}"`);
            window.dispatchEvent(new CustomEvent('workout-logged'));
          }
        } else {
          showToast('info', 'No active workout plan', 'Create a workout plan first to log completions.');
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to log workout', 'API error encountered.');
      }
      return;
    }

    // 5. Logging Command - Meal Plan Slots (breakfast, lunch, dinner, snacks)
    const mealMatch = transcript.match(/^(?:log(?:\s+my)?|add(?:\s+my)?|track)\s+(breakfast|lunch|dinner|snacks|snack)(?:\s+to\s+tracker)?$/i);
    if (mealMatch) {
      let slot = mealMatch[1].toLowerCase();
      if (slot === 'snack') slot = 'snacks';

      const todayStr = getLocalDateString(new Date());

      try {
        const res = await api.post('/meal-plan/log', {
          date: todayStr,
          mealType: slot
        });
        if (res.data.success) {
          showToast('success', `${slot.charAt(0).toUpperCase() + slot.slice(1)} logged to tracker`, `Added meal plan items to daily calorie log. Recognized: "${transcript}"`);
          window.dispatchEvent(new CustomEvent('meal-logged', { detail: { mealType: slot } }));
        }
      } catch (err) {
        console.error(err);
        const errMsg = err.response?.data?.error || 'API error encountered.';
        if (err.response?.status === 404 || errMsg.toLowerCase().includes('not found')) {
          showToast('error', 'No meal plan found', 'Please generate today\'s meal plan first inside Meal Plan.');
        } else {
          showToast('error', 'Failed to log meal', errMsg);
        }
      }
      return;
    }

    // Command Fallback
    showToast('error', 'Command not recognized', `Could not parse: "${transcript}". Try saying: "log breakfast", "log 500ml water", or "go to dashboard".`);
  };

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={toggleListen}
        className={`relative p-2 rounded-xl border transition-all ${
          isListening 
            ? 'bg-red-500/20 border-red-500/50 text-red-400 shadow-lg shadow-red-500/10' 
            : 'text-snow hover:text-gold bg-navy-light/35 border-gold/10 hover:border-gold/20'
        }`}
        title={isSupported ? "Voice Assistant (Click to command)" : "Voice Assistant (Unsupported)"}
      >
        {isListening ? (
          <>
            <Mic className="h-5 w-5 animate-pulse" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          </>
        ) : isSupported ? (
          <Mic className="h-5 w-5" />
        ) : (
          <MicOff className="h-5 w-5 opacity-45" />
        )}
      </motion.button>

      {/* Floating Action / Voice Toast Feedback Overlay */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.9 }}
            className="fixed top-18 right-6 z-50 w-80 glass-panel p-4 rounded-xl border border-gold/20 flex gap-3 shadow-2xl backdrop-blur-md"
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
              {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />}
              {toast.type === 'info' && <MessageSquare className="h-5 w-5 text-gold animate-bounce" />}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold text-snow block">{toast.message}</span>
              {toast.details && (
                <span className="text-[10px] text-snow-dim block mt-1 leading-normal">
                  {toast.details}
                </span>
              )}
            </div>
            <button 
              onClick={() => setToast(null)}
              className="text-snow-dim hover:text-snow shrink-0 h-fit"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoiceAssistant;
