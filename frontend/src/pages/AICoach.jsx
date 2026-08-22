import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Send,
  Trash2,
  AlertCircle,
  Brain,
  User,
  RefreshCw,
  X,
  Camera,
  Image as ImageIcon,
  Check,
  Plus,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Settings,
  Pencil,
  Search,
  Menu,
  Flame,
  Zap,
  Droplets,
  Footprints,
  Heart,
  TrendingDown,
  TrendingUp,
  Cookie
} from 'lucide-react';
import api from '../services/api';
import ReactMarkdown from 'react-markdown';
import BrandedLoader from '../components/BrandedLoader';
import { useAuth } from '../context/AuthContext';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

export default function AICoach() {
  const { user } = useAuth();

  const [insights, setInsights] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [inputMessage, setInputMessage] = useState('');

  const [loadingInsights, setLoadingInsights] = useState(true);
  const [loadingChat, setLoadingChat] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null); // { file, previewUrl, name, size, source: 'camera' | 'gallery' }
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const photoMenuRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Conversation Management States
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingConvId, setEditingConvId] = useState(null);
  const [editTitleText, setEditTitleText] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingConvId, setDeletingConvId] = useState(null);

  useBodyScrollLock(sidebarOpen || showDeleteConfirm || isCameraOpen);

  // Close photo options menu on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (photoMenuRef.current && !photoMenuRef.current.contains(event.target)) {
        setShowPhotoMenu(false);
      }
    };
    const handleKeyDownDoc = (event) => {
      if (event.key === 'Escape') {
        setShowPhotoMenu(false);
        if (isCameraOpen) {
          closeLiveCamera();
        }
      }
    };
    if (showPhotoMenu || isCameraOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDownDoc);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDownDoc);
    };
  }, [showPhotoMenu, isCameraOpen]);

  // Bind media stream to video element when camera is opened
  useEffect(() => {
    if (isCameraOpen && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraOpen, isCameraStarting]);

  // Clean up camera stream and preview object URL on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        try {
          streamRef.current.getTracks().forEach(track => track.stop());
        } catch (e) {}
        streamRef.current = null;
      }
      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(selectedImage.previewUrl);
      }
    };
  }, []);

  // Web Speech API support flags
  const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const hasSpeechRec = !!SpeechRecognition;
  const hasSpeechSyn = typeof window !== 'undefined' && !!window.speechSynthesis;

  // Voice Assistant States
  const [micState, setMicState] = useState('idle'); // 'idle' | 'listening' | 'processing'
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [isSpeechPaused, setIsSpeechPaused] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [voices, setVoices] = useState([]);

  const [autoSpeak, setAutoSpeak] = useState(() => {
    try {
      const saved = localStorage.getItem('maxxfit_auto_speak');
      return saved ? JSON.parse(saved) : false;
    } catch (e) {
      return false;
    }
  });

  const [voiceSettings, setVoiceSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('maxxfit_voice_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.pitch === 'number') {
          parsed.pitch = Math.min(parsed.pitch, 1.2);
        }
        if (parsed && !parsed.speechLanguage) {
          parsed.speechLanguage = 'auto';
        }
        return parsed;
      }
      return {
        voiceURI: '',
        rate: 1,
        pitch: 1,
        volume: 1,
        speechLanguage: 'auto'
      };
    } catch (e) {
      return { voiceURI: '', rate: 1, pitch: 1, volume: 1, speechLanguage: 'auto' };
    }
  });

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const latestTranscriptRef = useRef('');

  // Save Auto Speak state
  useEffect(() => {
    localStorage.setItem('maxxfit_auto_speak', JSON.stringify(autoSpeak));
  }, [autoSpeak]);

  // Save Voice Settings
  useEffect(() => {
    localStorage.setItem('maxxfit_voice_settings', JSON.stringify(voiceSettings));
  }, [voiceSettings]);

  // Load SpeechSynthesis voices
  useEffect(() => {
    if (!hasSpeechSyn) return;
    const updateVoices = () => {
      const synth = window.speechSynthesis;
      const v = synth.getVoices();
      setVoices(v);
      if (!voiceSettings.voiceURI && v.length > 0) {
        // Try Indian English first, then general English, then first voice
        const defaultVoice = v.find(voice => voice.lang === 'en-IN' || voice.name.toLowerCase().includes('india')) 
          || v.find(voice => voice.lang.startsWith('en')) 
          || v[0];
        setVoiceSettings(prev => ({ 
          ...prev, 
          voiceURI: defaultVoice.voiceURI,
          pitch: Math.min(prev.pitch, 1.2) 
        }));
      }
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [hasSpeechSyn]);

  // Global Clean Up on Unmount
  useEffect(() => {
    return () => {
      if (hasSpeechSyn) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [hasSpeechSyn]);

  // Clean Markdown Helper for cleaner text-to-speech output
  const cleanMarkdownForSpeech = (text) => {
    if (!text) return '';
    return text
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // Convert link Markdown to plain text
      .replace(/[*_`~]/g, '')                   // Strip formats
      .replace(/#+\s+/g, '')                    // Strip headers
      .replace(/-\s+/g, '')                     // Strip lists
      .replace(/>\s+/g, '')                     // Strip blockquotes
      .replace(/:\w+:/g, '')                    // Strip emojis
      .trim();
  };

  // Convert a number to words for a given language
  // targetLang: 'hi' (Hindi Devanagari), 'hi-roman' (Hinglish/Punjlish Roman), 'en' (English)
  const numberToWordsForLang = (num, targetLang) => {
    const n = parseInt(num, 10);
    if (isNaN(n)) return String(num);

    // ---- English words (used as fallback and for 'en') ----
    const enOnes = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
      'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
      'seventeen', 'eighteen', 'nineteen'];
    const enTens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    // ---- Hinglish / Punjlish Roman words ----
    const romanOnes = ['', 'ek', 'do', 'teen', 'chaar', 'paanch', 'chhe', 'saat', 'aath', 'nau',
      'das', 'gyarah', 'barah', 'terah', 'chaudah', 'pandrah', 'solah',
      'satrah', 'atharah', 'unnis'];
    const romanTens = ['', '', 'bees', 'tees', 'chaalees', 'pachaas', 'saath', 'sattar', 'assi', 'nabbe'];

    // ---- Hindi Devanagari words ----
    const hiOnes = ['', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
      'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह',
      'सत्रह', 'अठारह', 'उन्नीस'];
    const hiTens = ['', '', 'बीस', 'तीस', 'चालीस', 'पचास', 'साठ', 'सत्तर', 'अस्सी', 'नब्बे'];

    const ones = targetLang === 'hi' ? hiOnes : targetLang === 'hi-roman' ? romanOnes : enOnes;
    const tens = targetLang === 'hi' ? hiTens : targetLang === 'hi-roman' ? romanTens : enTens;
    const hundred = targetLang === 'hi' ? 'सौ' : targetLang === 'hi-roman' ? 'sau' : 'hundred';
    const thousand = targetLang === 'hi' ? 'हज़ार' : targetLang === 'hi-roman' ? 'hazaar' : 'thousand';
    const lakh = targetLang === 'hi' ? 'लाख' : targetLang === 'hi-roman' ? 'lakh' : 'lakh';
    const crore = targetLang === 'hi' ? 'करोड़' : targetLang === 'hi-roman' ? 'crore' : 'crore';
    const zero = targetLang === 'hi' ? 'शून्य' : targetLang === 'hi-roman' ? 'shunya' : 'zero';
    const and = targetLang === 'hi' ? '' : targetLang === 'hi-roman' ? '' : 'and ';

    if (n === 0) return zero;

    const convertBelow100 = (x) => {
      if (x < 20) return ones[x];
      const t = tens[Math.floor(x / 10)];
      const o = ones[x % 10];
      return o ? `${t} ${o}` : t;
    };

    const convertBelow1000 = (x) => {
      if (x < 100) return convertBelow100(x);
      const h = ones[Math.floor(x / 100)];
      const rem = x % 100;
      return rem === 0
        ? `${h} ${hundred}`
        : `${h} ${hundred} ${and}${convertBelow100(rem)}`;
    };

    const parts = [];
    let remaining = Math.abs(n);

    if (remaining >= 10000000) {
      parts.push(`${convertBelow1000(Math.floor(remaining / 10000000))} ${crore}`);
      remaining %= 10000000;
    }
    if (remaining >= 100000) {
      parts.push(`${convertBelow1000(Math.floor(remaining / 100000))} ${lakh}`);
      remaining %= 100000;
    }
    if (remaining >= 1000) {
      parts.push(`${convertBelow1000(Math.floor(remaining / 1000))} ${thousand}`);
      remaining %= 1000;
    }
    if (remaining > 0) {
      parts.push(convertBelow1000(remaining));
    }

    return (n < 0 ? (targetLang === 'hi' ? 'ऋण ' : targetLang === 'hi-roman' ? 'minus ' : 'minus ') : '') + parts.join(' ');
  };

  // Replace all standalone numbers in text with spoken-word equivalents for TTS
  const convertNumbersForSpeech = (text, targetLang) => {
    if (targetLang === 'en') return text; // English TTS handles its own numbers fine
    // Match integers including those attached to units like 150g, 2500kcal, 40%
    return text.replace(/(\d+(\.\d+)?)/g, (match, numStr) => {
      const isDecimal = numStr.includes('.');
      if (isDecimal) {
        // Speak decimal as two parts: e.g. 3.5 → "teen dashmlav paanch" (hi-roman)
        const [intPart, decPart] = numStr.split('.');
        const intWord = numberToWordsForLang(parseInt(intPart, 10), targetLang);
        const decWord = [...decPart].map(d => numberToWordsForLang(parseInt(d, 10), targetLang)).join(' ');
        const point = targetLang === 'hi' ? 'दशमलव' : 'point';
        return `${intWord} ${point} ${decWord}`;
      }
      return numberToWordsForLang(parseInt(numStr, 10), targetLang);
    });
  };

  // Speech Recognition (Speech-to-Text) Logic
  // Helper to detect language of the active conversation from chat history or manual settings
  const detectSpeechLanguage = () => {
    if (voiceSettings.speechLanguage && voiceSettings.speechLanguage !== 'auto') {
      return voiceSettings.speechLanguage;
    }

    // Check if there is something typed in the input box first
    const currentInputText = inputMessage.trim();
    const textToCheck = currentInputText || (chatHistory.length > 0 ? [...chatHistory].reverse().find(m => m.role === 'user')?.content : '') || '';

    if (!textToCheck) return 'en-IN'; // Default to Indian English if no history/input

    // Gurmukhi characters (Punjabi script) → pa-IN
    if (/[\u0A00-\u0A7F]/.test(textToCheck)) return 'pa-IN';

    // Devanagari characters (Hindi script) → hi-IN
    if (/[\u0900-\u097F]/.test(textToCheck)) return 'hi-IN';

    // Roman-script Punjlish detection
    const punjabiWords = /\b(mainu|menu|tenu|tuhanu|dasso|chahida|layi|karda|kardi|gaya|si|naal|hun|kara|vadh|ghat|kinne|hunda|banda|ohi|ehe|vekh)\b/i;
    if (punjabiWords.test(textToCheck)) return 'hi-IN';

    // Hinglish words (Roman Hindi)
    const hinglishWords = /\b(mujhe|batao|chahiye|kya|hain|liye|karna|chawal|paneer|khana|kaise|bataiye|karu|rha|rhi|hai|aur|nahi|bahut|zyada|thoda)\b/i;
    if (hinglishWords.test(textToCheck)) return 'hi-IN';

    // Default: English
    return 'en-IN';
  };

  const startListening = () => {
    if (!hasSpeechRec) return;

    // Reset transcription ref
    latestTranscriptRef.current = '';

    // Stop active playback if speaking
    if (hasSpeechSyn) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (err) {
        console.error('Abort active recognition error:', err);
      }
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = detectSpeechLanguage();
    console.log('Speech recognition language set to:', recognition.lang);

    recognition.onstart = () => {
      setMicState('listening');
    };

    recognition.onspeechstart = () => {
      setMicState('listening');
    };

    recognition.onspeechend = () => {
      setMicState('processing');
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map(result => result[0].transcript)
        .join('');
      setInputMessage(transcript);
      latestTranscriptRef.current = transcript;
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error event:', event.error);
      if (event.error === 'not-allowed') {
        setErrorMsg('Microphone access denied. Please check your browser permissions.');
      } else {
        setErrorMsg(`Speech recognition error: ${event.error}`);
      }
      setMicState('idle');
    };

    recognition.onend = () => {
      setMicState('idle');
      // If we have a captured transcript, trigger the automatic send sequence
      if (latestTranscriptRef.current.trim()) {
        const textToSend = latestTranscriptRef.current.trim();
        latestTranscriptRef.current = '';
        triggerAutoSend(textToSend);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      console.error('Speech start error:', err);
      setMicState('idle');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleMicClick = () => {
    if (micState === 'idle') {
      startListening();
    } else {
      stopListening();
    }
  };

  // Helper function to handle sending messages automatically (for both manual submit and voice end)
  const triggerAutoSend = async (messageText) => {
    if (!messageText.trim()) return;

    // Check if we have an active conversation. If not, create one first!
    let currentConvId = activeConvId;
    if (!currentConvId) {
      try {
        const convRes = await api.post('/conversations', { title: 'New Chat' });
        if (convRes.data.success) {
          const newConv = convRes.data.conversation;
          setConversations(prev => [newConv, ...prev]);
          setActiveConvId(newConv._id);
          currentConvId = newConv._id;
        } else {
          setErrorMsg('Could not establish chat session.');
          return;
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Could not establish chat session.');
        return;
      }
    }

    setInputMessage('');
    setSendingMessage(true);
    setErrorMsg('');

    // Optimistically add user message to history
    const tempUserMsg = {
      _id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, tempUserMsg]);

    try {
      const res = await api.post('/ai-coach/chat', {
        message: messageText,
        conversationId: currentConvId
      });
      if (res.data.success) {
        if (res.data.coachMessage) {
          setChatHistory(prev => {
            const filtered = prev.filter(m => m._id !== tempUserMsg._id);
            return [...filtered, res.data.userMessage, res.data.coachMessage];
          });

          // Fetch conversations list again to update the title & ordering (bump to top)
          fetchConversations();

          // Trigger Auto Speak if enabled
          if (autoSpeak) {
            setTimeout(() => {
              speakMessage(res.data.coachMessage._id, res.data.coachMessage.content);
            }, 100);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Connection error. Chat response could not be loaded.');
      // Remove optimistic message if send failed
      setChatHistory(prev => prev.filter(m => m._id !== tempUserMsg._id));
    } finally {
      setSendingMessage(false);
    }
  };

  // Speech Synthesis (Text-to-Speech) Logic
  const speakMessage = (messageId, text) => {
    if (!hasSpeechSyn) return;

    window.speechSynthesis.cancel();

    if (speakingMessageId === messageId && !isSpeechPaused) {
      setSpeakingMessageId(null);
      setIsSpeechPaused(false);
      return;
    }

    const cleanedText = cleanMarkdownForSpeech(text);

    // ─── STEP 1: Detect language ONCE ──────────────────────────────────────────
    // Returns: 'pa-roman' | 'hi' | 'hi-roman' | 'en'
    const detectTTSLang = (responseText) => {
      // Script-level checks are 100% reliable
      if (/[\u0A00-\u0A7F]/.test(responseText)) return 'pa-roman'; // Legacy Gurmukhi → Treat as Punjlish
      if (/[\u0900-\u097F]/.test(responseText)) return 'hi';       // Devanagari → Hindi

      // For Roman script, only use high-confidence, unambiguous words.
      // Deliberately excluded: 'the', 'ka', 'ki', 'ke', 'ko', 'se', 'bhi', 'tha', 'thi'
      // because they match normal English text and cause false positives.
      const PUNJLISH = new Set([
        'mainu', 'menu', 'tenu', 'tuhanu', 'dasso', 'chahida', 'chahide',
        'layi', 'naal', 'vadh', 'ghat', 'kinne', 'hunda', 'vekh',
        'peenda', 'janda', 'tusi', 'kive', 'kiven', 'chaida', 'chaide',
        'kitta', 'kita', 'kidda', 'kiddan', 'ohi', 'ehe', 'vadhia'
      ]);
      const HINGLISH = new Set([
        'mujhe', 'batao', 'chahiye', 'karna', 'kaise', 'bataiye',
        'karu', 'nahi', 'bahut', 'zyada', 'thoda', 'dijiye',
        'btao', 'hoon', 'kuch', 'krna', 'btaye', 'jaiye',
        'karenge', 'milega', 'milegi', 'chahte', 'chahti', 'raha', 'rahi'
      ]);

      const words = responseText.toLowerCase().split(/[^a-z]+/).filter(Boolean);
      let pCount = 0, hCount = 0;
      for (const w of words) {
        if (PUNJLISH.has(w)) pCount++;
        if (HINGLISH.has(w)) hCount++;
      }

      // Require at least 2 matching tokens to avoid false positives
      if (pCount >= 2 && pCount >= hCount) return 'pa-roman'; // Punjlish
      if (hCount >= 2) return 'hi-roman';                      // Hinglish
      // Single strong match still counts
      if (pCount === 1 && hCount === 0) return 'pa-roman';
      if (hCount === 1 && pCount === 0) return 'hi-roman';

      return 'en'; // Pure English
    };

    const ttsLang = detectTTSLang(cleanedText);

    // ─── STEP 2: Map TTS lang → number-conversion lang ─────────────────────────
    // 'hi' and 'hi-roman' → use Hindi words for Devanagari or Roman Hindi
    // 'en' and 'pa-roman' → leave numbers as-is (English TTS handles digits natively)
    const numberLangMap = { 'pa-roman': 'en', hi: 'hi', 'hi-roman': 'hi-roman', en: 'en' };
    const targetNumberLang = numberLangMap[ttsLang] || 'en';
    const speechText = convertNumbersForSpeech(cleanedText, targetNumberLang);
    const utterance = new SpeechSynthesisUtterance(speechText);

    // ─── STEP 3: Pick best voice using the same detected lang ──────────────────
    const selectVoice = () => {
      // Determine the required voice category from the detected lang
      // Punjlish uses English TTS per requirements
      const needsHi = ttsLang === 'hi' || ttsLang === 'hi-roman';
      const needsEn = ttsLang === 'en' || ttsLang === 'pa-roman';

      // If user selected a voice, only honour it if it matches the required language
      if (voiceSettings.voiceURI) {
        const sel = voices.find(v => v.voiceURI === voiceSettings.voiceURI);
        if (sel) {
          const vl = sel.lang.toLowerCase();
          if (needsHi && (vl.startsWith('hi') || sel.name.toLowerCase().includes('hindi'))) return sel;
          if (needsEn && (vl.startsWith('en')))                                            return sel;
        }
      }

      if (needsHi) {
        return voices.find(v => v.lang.startsWith('hi') || v.name.toLowerCase().includes('hindi'))
            || voices.find(v => v.lang.startsWith('en'))
            || voices[0];
      }

      // English & Punjlish — prefer en-IN, then any en-*
      return voices.find(v => v.lang === 'en-IN' || v.name.toLowerCase().includes('india'))
          || voices.find(v => v.lang.startsWith('en'))
          || voices[0];
    };

    const activeVoice = selectVoice();
    if (activeVoice) {
      utterance.voice = activeVoice;
      utterance.lang = activeVoice.lang;
    }

    utterance.rate   = voiceSettings.rate;
    utterance.pitch  = voiceSettings.pitch;
    utterance.volume = voiceSettings.volume;

    utterance.onstart = () => { setSpeakingMessageId(messageId); setIsSpeechPaused(false); };
    utterance.onpause  = () => setIsSpeechPaused(true);
    utterance.onresume = () => setIsSpeechPaused(false);
    utterance.onend    = () => { setSpeakingMessageId(null); setIsSpeechPaused(false); };
    utterance.onerror  = () => { setSpeakingMessageId(null); setIsSpeechPaused(false); };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const pauseSpeech = () => {
    if (hasSpeechSyn && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsSpeechPaused(true);
    }
  };

  const resumeSpeech = () => {
    if (hasSpeechSyn) {
      window.speechSynthesis.resume();
      setIsSpeechPaused(false);
    }
  };

  const stopSpeech = () => {
    if (hasSpeechSyn) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      setIsSpeechPaused(false);
    }
  };

  // Equalizer visual component
  const Equalizer = () => (
    <div className="flex items-end gap-[2px] h-3 w-4">
      <motion.div
        className="w-[2px] bg-gold rounded-full"
        animate={isSpeechPaused ? { height: "30%" } : { height: ["20%", "100%", "20%"] }}
        transition={isSpeechPaused ? { duration: 0 } : { repeat: Infinity, duration: 0.8, ease: "easeInOut" }}
      />
      <motion.div
        className="w-[2px] bg-gold rounded-full"
        animate={isSpeechPaused ? { height: "50%" } : { height: ["40%", "100%", "40%"] }}
        transition={isSpeechPaused ? { duration: 0 } : { repeat: Infinity, duration: 0.5, ease: "easeInOut" }}
      />
      <motion.div
        className="w-[2px] bg-gold rounded-full"
        animate={isSpeechPaused ? { height: "20%" } : { height: ["10%", "90%", "10%"] }}
        transition={isSpeechPaused ? { duration: 0 } : { repeat: Infinity, duration: 0.7, ease: "easeInOut" }}
      />
    </div>
  );

  // Speaker button controls component (inline)
  const SpeakerControls = ({ messageId, text }) => {
    const isSpeakingThis = speakingMessageId === messageId;

    if (isSpeakingThis) {
      return (
        <div className="inline-flex items-center gap-1.5 bg-navy/80 px-2 py-1 rounded-lg border border-gold/30 shadow-sm shrink-0">
          <Equalizer />
          {isSpeechPaused ? (
            <button
              type="button"
              onClick={resumeSpeech}
              className="p-1 text-gold hover:text-gold-hover hover:bg-gold/10 rounded transition-colors cursor-pointer"
              title="Resume voice playback"
              aria-label="Resume voice playback"
            >
              <Play className="h-3 w-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseSpeech}
              className="p-1 text-gold hover:text-gold-hover hover:bg-gold/10 rounded transition-colors cursor-pointer"
              title="Pause voice playback"
              aria-label="Pause voice playback"
            >
              <Pause className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={stopSpeech}
            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
            title="Stop voice playback"
            aria-label="Stop voice playback"
          >
            <Square className="h-3 w-3" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => speakMessage(messageId, text)}
        className="p-1.5 text-snow-dim hover:text-gold rounded-lg hover:bg-navy-light/50 transition-all border border-transparent hover:border-gold/15 shrink-0"
        title="Speak message"
        aria-label="Speak message"
      >
        <Volume2 className="h-4 w-4" />
      </button>
    );
  };

  // Fetch Insights
  const fetchInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await api.get('/ai-coach/insights');
      if (res.data.success) {
        setInsights(res.data.insights || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to generate insights. Please try again.');
    } finally {
      setLoadingInsights(false);
    }
  };

  // Fetch all conversations from backend
  const fetchConversations = async () => {
    try {
      const res = await api.get('/conversations');
      if (res.data.success) {
        const convList = res.data.conversations || [];
        setConversations(convList);

        if (activeConvId && !convList.some(c => c._id === activeConvId)) {
          setActiveConvId('');
        }
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  // Lazy-load message history for a specific conversation
  const loadConversationMessages = async (convId) => {
    if (!convId) {
      setChatHistory([]);
      setLoadingChat(false);
      return;
    }

    setLoadingChat(true);
    try {
      const res = await api.get(`/conversations/${convId}`);
      if (res.data.success) {
        setChatHistory(res.data.messages || []);
      }
    } catch (err) {
      console.error('Failed to load messages for conversation:', convId, err);
      setErrorMsg('Failed to load chat history.');
    } finally {
      setLoadingChat(false);
    }
  };

  // Start new conversation (clean new-chat/welcome state)
  const handleNewChat = () => {
    setActiveConvId('');
    setChatHistory([]);
    setErrorMsg('');
    setSuccessMsg('');
    setSidebarOpen(false); // Close mobile drawer
  };

  // Inline edit renaming
  const startRenaming = (convId, currentTitle) => {
    setEditingConvId(convId);
    setEditTitleText(currentTitle);
  };

  const handleRenameSave = async (convId) => {
    if (!editTitleText.trim()) {
      setEditingConvId(null);
      return;
    }

    try {
      const res = await api.patch(`/conversations/${convId}`, { title: editTitleText.trim() });
      if (res.data.success) {
        setConversations(prev => prev.map(c => c._id === convId ? { ...c, title: editTitleText.trim() } : c));
      }
    } catch (err) {
      console.error('Rename failed:', err);
      setErrorMsg('Failed to rename conversation.');
    } finally {
      setEditingConvId(null);
    }
  };

  // Delete option
  const handleDeleteClick = (convId) => {
    setDeletingConvId(convId);
    setShowDeleteConfirm(true);
  };

  const executeDeleteConversation = async () => {
    stopSpeech();
    if (!deletingConvId) {
      // Unsaved / local new chat session
      setChatHistory([]);
      setActiveConvId('');
      setShowDeleteConfirm(false);
      setDeletingConvId(null);
      setSuccessMsg('Conversation deleted.');
      setTimeout(() => setSuccessMsg(''), 3000);
      return;
    }

    try {
      const res = await api.delete(`/conversations/${deletingConvId}`);
      if (res.data.success) {
        setConversations(prev => prev.filter(c => c._id !== deletingConvId));

        if (activeConvId === deletingConvId) {
          setActiveConvId('');
          setChatHistory([]);
        }
        setSuccessMsg('Conversation deleted.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error('Delete failed:', err);
      setErrorMsg('Failed to delete conversation.');
    } finally {
      setShowDeleteConfirm(false);
      setDeletingConvId(null);
    }
  };

  // Search filter effect (debounced)
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim()) {
        handleSearchBackend(searchQuery);
      } else {
        fetchConversations();
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleSearchBackend = async (query) => {
    try {
      const res = await api.get(`/conversations/search?q=${encodeURIComponent(query)}`);
      if (res.data.success) {
        setConversations(res.data.conversations || []);
      }
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  // Fetch initial data
  useEffect(() => {
    fetchConversations();
    fetchInsights();
  }, []);

  // Sync active conversation
  useEffect(() => {
    if (activeConvId) {
      loadConversationMessages(activeConvId);
    } else {
      setChatHistory([]);
      setLoadingChat(false);
    }
  }, [activeConvId]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, sendingMessage]);

  // Auto-resize textarea as user types multi-line text (ChatGPT-style)
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    if (!inputMessage) {
      textarea.style.height = '42px';
      return;
    }

    textarea.style.height = '42px';
    const scrollHeight = textarea.scrollHeight;
    const newHeight = Math.min(Math.max(scrollHeight, 42), 140);
    textarea.style.height = `${newHeight}px`;
  }, [inputMessage]);

  // Handle Key Down for multi-line support (Enter = Send, Shift+Enter = Newline)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (selectedImage && !sendingMessage && !loadingChat && !analyzingImage) {
        executeAnalyzeImage(selectedImage.file);
        return;
      }
      if (!inputMessage.trim() || sendingMessage || loadingChat) return;
      const userMessageText = inputMessage.trim();
      triggerAutoSend(userMessageText);
      if (textareaRef.current) {
        textareaRef.current.style.height = '42px';
      }
    }
  };

  // Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (selectedImage && !sendingMessage && !loadingChat && !analyzingImage) {
      executeAnalyzeImage(selectedImage.file);
      return;
    }
    if (!inputMessage.trim() || sendingMessage || loadingChat) return;
    const userMessageText = inputMessage.trim();
    triggerAutoSend(userMessageText);
    if (textareaRef.current) {
      textareaRef.current.style.height = '42px';
    }
  };

  // Stop camera stream tracks
  const stopCameraStream = () => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach(track => track.stop());
      } catch (err) {
        console.warn('Error stopping camera tracks:', err);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Open Live Camera with getUserMedia
  const openLiveCamera = async (facingMode = 'environment') => {
    setShowPhotoMenu(false);
    setErrorMsg('');
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback to HTML5 file input if getUserMedia is unavailable
      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
        cameraInputRef.current.click();
      }
      return;
    }

    setIsCameraOpen(true);
    setIsCameraStarting(true);
    stopCameraStream();

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (e) {
        // Fallback to default video device
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setIsCameraStarting(false);
    } catch (err) {
      console.warn('Camera access error:', err);
      setIsCameraStarting(false);
      const isDenied = err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError';
      const msg = isDenied
        ? "Camera permission was denied. Please allow camera access in your browser settings, or choose a photo from your gallery instead."
        : "Camera access isn't available on this device. You can choose a photo from your gallery instead.";
      setCameraError(msg);
      setErrorMsg(msg);
    }
  };

  // Close Live Camera
  const closeLiveCamera = () => {
    stopCameraStream();
    setIsCameraOpen(false);
    setIsCameraStarting(false);
    setCameraError('');
  };

  // Toggle between front and rear cameras
  const toggleCameraFacingMode = () => {
    const nextMode = cameraFacingMode === 'environment' ? 'user' : 'environment';
    setCameraFacingMode(nextMode);
    openLiveCamera(nextMode);
  };

  // Capture current video frame to JPEG File
  const capturePhotoFromStream = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setErrorMsg('Camera stream not ready. Please try again.');
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      // If user camera, mirror it back to normal
      if (cameraFacingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (!blob) {
          setErrorMsg('Failed to capture photo from camera.');
          closeLiveCamera();
          return;
        }

        const file = new File([blob], `camera-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        closeLiveCamera();
        processSelectedFile(file, 'camera');
      }, 'image/jpeg', 0.92);
    } catch (err) {
      console.error('Error capturing photo:', err);
      setErrorMsg('Failed to capture photo. Please try again.');
      closeLiveCamera();
    }
  };

  // Trigger Native Camera Capture (Live Camera or Fallback)
  const handleTriggerCamera = () => {
    setShowPhotoMenu(false);
    setErrorMsg('');
    openLiveCamera(cameraFacingMode);
  };

  // Trigger Device Media / Gallery Picker
  const handleTriggerGallery = () => {
    setShowPhotoMenu(false);
    setErrorMsg('');
    try {
      if (galleryInputRef.current) {
        galleryInputRef.current.value = '';
        galleryInputRef.current.click();
      }
    } catch (err) {
      console.warn('Gallery trigger failed:', err);
      setErrorMsg('Failed to open file picker.');
    }
  };

  // Process & Validate Selected Image File (Camera / Gallery)
  const processSelectedFile = (file, source = 'gallery') => {
    if (!file) return;

    // Validate file type
    if (!file.type || !file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    // Validate file size (20MB limit)
    const MAX_SIZE_MB = 20;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setErrorMsg(`Image size is too large. Please select a photo under ${MAX_SIZE_MB}MB.`);
      return;
    }

    setErrorMsg('');

    // Revoke previous object URL if any
    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImage({
      file,
      previewUrl,
      name: file.name || (source === 'camera' ? 'Camera Capture' : 'Meal Photo'),
      size: file.size,
      source
    });
  };

  // Unified Image File Selection Handler (Input change event)
  const handleImageSelected = (e, source = 'gallery') => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file, source);
    }
    e.target.value = '';
  };

  // Retain backward-compatible handleImageUpload alias
  const handleImageUpload = (e) => {
    handleImageSelected(e, 'gallery');
  };

  // Remove / Discard Selected Image
  const handleRemoveSelectedImage = () => {
    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }
    setSelectedImage(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  // Execute AI Coach Image Analysis with Client-Side Canvas Compression
  const executeAnalyzeImage = async (file) => {
    if (!file || analyzingImage || sendingMessage) return;

    let currentConvId = activeConvId;
    if (!currentConvId) {
      try {
        const convRes = await api.post('/conversations', { title: 'New Chat' });
        if (convRes.data.success) {
          const newConv = convRes.data.conversation;
          setConversations(prev => [newConv, ...prev]);
          setActiveConvId(newConv._id);
          currentConvId = newConv._id;
        } else {
          setErrorMsg('Could not establish chat session.');
          return;
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Could not establish chat session.');
        return;
      }
    }

    setSendingMessage(true);
    setAnalyzingImage(true);
    setErrorMsg('');

    // Keep preview URL for optimistic display before clearing state
    const optimisticPreview = selectedImage?.previewUrl || null;

    // Optimistically add user upload placeholder message to history
    const tempUserMsg = {
      _id: Date.now().toString(),
      role: 'user',
      content: '[Uploading Food Photo...]',
      mediaData: optimisticPreview,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, tempUserMsg]);

    // Clear preview selection in input bar
    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }
    setSelectedImage(null);

    try {
      // Compress image client side using canvas
      const compressed = await compressImage(file);

      // Send to backend endpoint
      const res = await api.post('/ai-coach/analyze-image', {
        image: compressed.base64,
        mimeType: compressed.mimeType,
        conversationId: currentConvId
      });

      if (res.data.success) {
        setChatHistory(prev => {
          // Remove optimistic message
          const filtered = prev.filter(m => m._id !== tempUserMsg._id);
          return [...filtered, res.data.userMessage, res.data.coachMessage];
        });

        // Refresh conversation sidebar
        fetchConversations();

        // Trigger Auto Speak if enabled
        if (autoSpeak && res.data.coachMessage) {
          const analysis = res.data.coachMessage.imageAnalysis;
          const isFood = analysis && analysis.isFood !== false && (analysis.confidence || 0) >= 0.5 && (analysis.calories || 0) > 0;
          const msgText = isFood
            ? `Here is your food estimate: ${analysis.foodName}. Serving size ${analysis.servingSize || 'standard'}. It has ${analysis.calories} calories, ${analysis.protein} grams of protein, ${analysis.carbs} grams of carbohydrates, and ${analysis.fat} grams of fat.`
            : (analysis?.message || res.data.coachMessage.content || "I couldn't identify any food items in this photo. Please upload a clear photo of your meal.");

          setTimeout(() => {
            speakMessage(res.data.coachMessage._id, msgText);
          }, 100);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to analyze image.');
      setChatHistory(prev => prev.filter(m => m._id !== tempUserMsg._id));
    } finally {
      setSendingMessage(false);
      setAnalyzingImage(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onerror = (err) => reject(err);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onerror = (err) => reject(err);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max_width = 800;
          const max_height = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > max_width) {
              height *= max_width / width;
              width = max_width;
            }
          } else {
            if (height > max_height) {
              width *= max_height / height;
              height = max_height;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Get base64 string
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          const base64 = dataUrl.split(',')[1];
          resolve({ base64, mimeType: 'image/jpeg' });
        };
      };
    });
  };

  // Log visual analysis or cheat meal estimate to daily log using POST /api/calorie/log
  const handleLogToTracker = async (messageId, analysis) => {
    setErrorMsg('');
    try {
      const todayStr = new Date().toISOString().split('T')[0];

      // Support mapping fields from both imageAnalysis and cheatMealAnalysis
      const foodName = analysis.foodName || analysis.mealName || 'Cheat Meal';
      const calories = analysis.calories ?? analysis.estimatedCalories ?? 0;
      const protein = analysis.protein ?? analysis.estimatedProtein ?? 0;
      const carbs = analysis.carbs ?? analysis.estimatedCarbs ?? 0;
      const fat = analysis.fat ?? analysis.estimatedFat ?? 0;
      const fiber = analysis.fiber ?? analysis.estimatedFiber ?? 0;

      // Parse servingSize and servingUnit from analysis if available
      let servingSize = 1;
      let servingUnit = 'serving';
      if (analysis.servingSize && typeof analysis.servingSize === 'string') {
        const raw = analysis.servingSize.trim();
        const match = raw.match(/^([\d.]+)\s*(.*)$/);
        if (match) {
          servingSize = parseFloat(match[1]) || 1;
          servingUnit = match[2].trim() || 'serving';
        } else {
          servingUnit = raw;
        }
      }

      // Log to Calorie Counter
      const logRes = await api.post('/calorie/log', {
        date: todayStr,
        customFood: {
          name: foodName,
          calories: Number(calories),
          protein: Number(protein),
          carbs: Number(carbs),
          fat: Number(fat),
          fiber: Number(fiber),
          servingSize,
          servingUnit
        },
        quantity: 1
      });

      if (logRes.data.success) {
        // Mark message as logged in DB
        const dbRes = await api.put(`/ai-coach/chat/item/${messageId}/logged`);
        if (dbRes.data.success) {
          // Update local state to show logged checkmark
          setChatHistory(prev =>
            prev.map(m => m._id === messageId ? dbRes.data.message : m)
          );
          setSuccessMsg('Successfully logged estimate to Calorie Counter!');
          setTimeout(() => setSuccessMsg(''), 3000);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to log estimate.');
    }
  };

  const formatUpdatedTime = (updatedAt) => {
    try {
      const date = new Date(updatedAt);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} minutes ago`;
      if (diffHours < 24) {
        if (diffHours === 1) return '1 hour ago';
        return `${diffHours} hours ago`;
      }
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays} days ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  const SidebarContent = () => {
    return (
      <div className="flex flex-col h-full bg-navy-light/10 p-4">
        {/* New Chat Button */}
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full mb-4 py-3 px-4 bg-gold hover:bg-gold-hover text-navy font-extrabold rounded-xl transition-all shadow-lg shadow-gold/5 flex items-center justify-center gap-2 text-xs cursor-pointer"
          title="Start a new chat session"
          aria-label="New Chat"
        >
          <Plus className="h-4 w-4" />
          <span>New Chat</span>
        </button>

        {/* Search Input */}
        <div className="relative mb-4">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-snow-dim/60">
            <Search className="h-3.5 w-3.5" />
          </span>
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-navy border border-gold/15 rounded-xl pl-9 pr-3 py-2.5 text-snow text-xs focus:outline-none focus:border-gold transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin scrollbar-thumb-gold/10 scrollbar-track-transparent">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-6 px-4 space-y-2">
              <p className="text-[11px] text-snow-dim italic">
                {searchQuery ? 'No search results found.' : 'No conversations yet.'}
              </p>
              <p className="text-[10px] text-snow-dim/70">
                {searchQuery ? 'Try another search query.' : 'Start your first chat with MaxxFit AI Coach.'}
              </p>
              {!searchQuery && (
                <button
                  onClick={handleNewChat}
                  className="mt-2 text-[10px] text-gold border border-gold/20 hover:bg-gold/10 px-3 py-1.5 rounded-lg transition-colors font-bold cursor-pointer"
                >
                  Create Chat
                </button>
              )}
            </div>
          ) : (
            conversations.map((c) => {
              const isActive = activeConvId === c._id;
              const isEditing = editingConvId === c._id;

              return (
                <div
                  key={c._id}
                  onClick={() => !isEditing && setActiveConvId(c._id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all border ${isActive
                      ? 'bg-gold/10 border-gold/30 text-snow font-bold shadow-md shadow-gold/5'
                      : 'bg-navy-light/15 hover:bg-navy-light/35 border-transparent text-snow-dim hover:text-snow'
                    }`}
                >
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitleText}
                        onChange={(e) => setEditTitleText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameSave(c._id);
                          if (e.key === 'Escape') setEditingConvId(null);
                        }}
                        onBlur={() => handleRenameSave(c._id)}
                        autoFocus
                        className="w-full bg-navy text-snow text-xs px-2 py-0.5 rounded border border-gold/30 focus:outline-none focus:border-gold font-normal"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <>
                        <h6 className="text-xs truncate" title={c.title}>{c.title}</h6>
                        <span className="text-[9px] text-snow-dim/60 block mt-0.5 font-medium">
                          Updated {formatUpdatedTime(c.updatedAt)}
                        </span>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startRenaming(c._id, c.title);
                        }}
                        className="p-1 hover:text-gold text-snow-dim/60 transition-colors cursor-pointer"
                        title="Rename chat"
                        aria-label="Rename conversation"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(c._id);
                        }}
                        className="p-1 hover:text-red-400 text-snow-dim/60 transition-colors cursor-pointer"
                        title="Delete chat"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* User Card */}
        <div className="pt-3 mt-3 border-t border-gold/10 flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-gold/15 border border-gold/20 flex items-center justify-center text-gold font-extrabold text-xs shrink-0">
            {user?.profile?.name ? user.profile.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <h6 className="text-[11px] font-bold text-snow truncate">{user?.profile?.name || 'Athlete'}</h6>
            <p className="text-[9px] text-snow-dim/60 truncate">{user?.email}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            AI <span className="text-gold">Coach</span>
          </h2>
          <p className="text-snow-dim mt-1 text-sm">
            Actionable wellness advice grounded in your weight trends, workouts, diet plans, and recovery logs.
          </p>
        </div>

        {/* Refresh Insights button */}
        <button
          onClick={fetchInsights}
          disabled={loadingInsights}
          className="p-2.5 rounded-xl bg-navy-light/45 hover:bg-navy-light/75 border border-gold/10 hover:border-gold/25 transition-all text-gold disabled:opacity-50"
          title="Regenerate Insights"
        >
          <RefreshCw className={`h-4 w-4 ${loadingInsights ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Notifications */}
      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-500/10 dark:bg-red-950/40 border border-red-500/30 dark:border-red-500/20 text-red-600 dark:text-red-200 p-3 rounded-xl text-sm flex items-center gap-2"
          >
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-gold/10 border border-gold/20 text-gold-hover p-3 rounded-lg text-sm flex items-center gap-2"
          >
            <Sparkles className="h-5 w-5 text-gold shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Section: Auto-Generated Insights */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-snow-dim flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-gold" />
          <span>Daily Coach Insights</span>
        </h3>

        {loadingInsights ? (
          <div className="glass-panel py-6 rounded-xl border border-gold/15 flex items-center justify-center">
            <BrandedLoader size="md" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.map((insight, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.1 }}
                className="glass-panel p-4 rounded-xl border border-gold/15 hover:border-gold/30 transition-all flex items-start gap-3 shadow-md bg-gradient-to-br from-navy-light/10 to-transparent"
              >
                <div className="p-1.5 bg-gold/10 text-gold rounded-lg mt-0.5 shrink-0">
                  <Brain className="h-3.5 w-3.5" />
                </div>
                <p className="text-xs text-snow font-semibold leading-relaxed">
                  {insight}
                </p>
              </motion.div>
            ))}
            {insights.length === 0 && (
              <div className="col-span-full py-4 text-center text-xs text-snow-dim italic">
                No insights logged today yet. Update your calories, water, or workout logs to generate advice!
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Chat History Sidebar & Chat Engine */}
      <div className="flex flex-col lg:flex-row gap-6 h-[650px] relative">
        {/* Sidebar - Desktop (Persistent) */}
        <div className="hidden lg:flex flex-col w-72 bg-navy-light/10 border border-gold/15 rounded-2xl overflow-hidden shrink-0">
          <SidebarContent />
        </div>

        {/* Mobile Slide-out Drawer */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 bg-navy/80 backdrop-blur-sm z-40 lg:hidden"
                onClick={() => setSidebarOpen(false)}
              />
              {/* Drawer Container */}
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 w-80 bg-navy z-50 border-r border-gold/15 p-4 flex flex-col lg:hidden shadow-2xl overflow-y-auto overscroll-contain"
              >
                <div className="flex justify-between items-center pb-4 border-b border-gold/10 mb-4">
                  <span className="text-sm font-bold text-snow">Conversation History</span>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-1.5 text-snow-dim hover:text-snow bg-navy-light/45 rounded-lg cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
                <div className="flex-1 flex flex-col min-h-0">
                  <SidebarContent />
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Chat Engine (Main Panel) */}
        <div className="flex-1 glass-panel rounded-2xl border border-gold/15 overflow-hidden flex flex-col h-full relative min-w-0">
          {/* Chat Panel Header */}
          <div className="px-6 py-4 border-b border-gold/10 flex items-center justify-between bg-navy-light/20">
            <div className="flex items-center gap-2">
              {/* Hamburger trigger for mobile side panel */}
              <button
                type="button"
                onClick={() => setSidebarOpen(prev => !prev)}
                className="lg:hidden p-2 -ml-2 text-snow-dim hover:text-snow rounded-lg hover:bg-navy-light/35 transition-colors cursor-pointer"
                title="Open Chat History"
                aria-label="Toggle history menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="h-8 w-8 bg-gold/15 rounded-lg flex items-center justify-center text-gold">
                <Brain className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-snow">Coach Chat</h4>
                <p className="text-[10px] text-snow-dim">Ask questions about your calories, workouts, or recovery trends</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Auto Speak Toggle */}
              <button
                type="button"
                onClick={() => setAutoSpeak(prev => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-bold transition-all shadow-md active:scale-95 ${autoSpeak
                    ? 'bg-gold/15 border-gold/45 text-gold hover:bg-gold/25'
                    : 'bg-navy-light/45 border-gold/10 text-snow-dim hover:bg-navy-light/75 hover:text-snow'
                  }`}
                title={autoSpeak ? "Auto Speak is ON" : "Auto Speak is OFF"}
                aria-label="Toggle Auto Speak"
              >
                {autoSpeak ? (
                  <Volume2 className="h-3.5 w-3.5 text-gold" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-snow-dim" />
                )}
                <span className="hidden sm:inline">Auto Speak</span>
              </button>

              {/* Voice Settings Toggle */}
              <button
                type="button"
                onClick={() => setShowVoiceSettings(prev => !prev)}
                className={`p-2 rounded-xl border transition-all shadow-md active:scale-95 ${showVoiceSettings
                    ? 'bg-gold/15 border-gold text-gold'
                    : 'bg-navy-light/45 border-gold/10 hover:border-gold/25 text-snow-dim hover:text-snow'
                  }`}
                title="Configure Voice Settings"
                aria-label="Voice settings"
              >
                <Settings className="h-4 w-4" />
              </button>

              {chatHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDeleteClick(activeConvId || null)}
                  className="p-2 text-snow-dim hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                  title="Delete Conversation"
                  aria-label="Delete current conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Voice Settings Panel */}
          <AnimatePresence>
            {showVoiceSettings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b border-gold/15 bg-navy-light/10 p-5 space-y-4 text-xs overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-gold/10 pb-2">
                  <h5 className="font-extrabold text-gold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                    <Settings className="h-3.5 w-3.5" />
                    <span>Voice Settings</span>
                  </h5>
                  <button
                    type="button"
                    onClick={() => setShowVoiceSettings(false)}
                    className="text-snow-dim hover:text-snow p-1"
                    aria-label="Close voice settings"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {!hasSpeechSyn ? (
                  <div className="text-red-400 font-semibold text-center py-2 bg-red-950/20 rounded-lg border border-red-500/10">
                    Voice playback is unavailable in this browser.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Voice</label>
                        {voices.length === 0 ? (
                          <div className="text-[10px] text-snow-dim italic">Loading system voices...</div>
                        ) : (
                          <select
                            value={voiceSettings.voiceURI}
                            onChange={(e) => setVoiceSettings(prev => ({ ...prev, voiceURI: e.target.value }))}
                            className="w-full bg-navy border border-gold/15 rounded-lg px-2.5 py-1.5 text-snow text-xs focus:outline-none focus:border-gold transition-colors"
                          >
                            {voices.map((voice) => (
                              <option key={voice.voiceURI} value={voice.voiceURI}>
                                {voice.name} ({voice.lang})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-snow-dim">Speech Input Language</label>
                        <select
                          value={voiceSettings.speechLanguage || 'auto'}
                          onChange={(e) => setVoiceSettings(prev => ({ ...prev, speechLanguage: e.target.value }))}
                          className="w-full bg-navy border border-gold/15 rounded-lg px-2.5 py-1.5 text-snow text-xs focus:outline-none focus:border-gold transition-colors"
                        >
                          <option value="auto">Auto (Detect from chat)</option>
                          <option value="en-IN">English (India)</option>
                          <option value="hi-IN">Hindi (Devanagari)</option>
                          <option value="pa-IN">Punjabi (Gurmukhi)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-snow-dim">
                          <span>Speaking Rate</span>
                          <span className="text-gold font-mono">{voiceSettings.rate}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="2"
                          step="0.1"
                          value={voiceSettings.rate}
                          onChange={(e) => setVoiceSettings(prev => ({ ...prev, rate: parseFloat(e.target.value) }))}
                          className="w-full accent-gold bg-navy h-1 rounded-lg cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-snow-dim">
                          <span>Pitch</span>
                          <span className="text-gold font-mono">{voiceSettings.pitch}</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="1.2"
                          step="0.1"
                          value={voiceSettings.pitch}
                          onChange={(e) => setVoiceSettings(prev => ({ ...prev, pitch: parseFloat(e.target.value) }))}
                          className="w-full accent-gold bg-navy h-1 rounded-lg cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-snow-dim">
                          <span>Volume</span>
                          <span className="text-gold font-mono">{Math.round(voiceSettings.volume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={voiceSettings.volume}
                          onChange={(e) => setVoiceSettings(prev => ({ ...prev, volume: parseFloat(e.target.value) }))}
                          className="w-full accent-gold bg-navy h-1 rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dialog Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 bg-navy/35">
            {loadingChat ? (
              <div className="flex h-full items-center justify-center">
                <BrandedLoader size="lg" />
              </div>
            ) : (
              <>
                {chatHistory.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
                    <Brain className="h-10 w-10 text-gold/30" />
                    <p className="text-xs text-snow-dim max-w-sm">
                      How can I help you reach your goals today? Try asking:
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center max-w-md">
                      {[
                        "What adjustments should I make to my meals today?",
                        "Am I hitting my daily calorie and water target?",
                        "How can I improve my workout streak recovery?"
                      ].map((sample, sIdx) => (
                        <button
                          key={sIdx}
                          onClick={() => setInputMessage(sample)}
                          className="text-[10px] py-1.5 px-3 bg-navy-light/45 hover:bg-navy-light/75 text-snow rounded-xl border border-gold/10 hover:border-gold/20 transition-all font-semibold"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatHistory.map((msg) => {
                  const isUser = msg.role === 'user';
                  const analysis = msg.imageAnalysis;
                  const cheatData = msg.cheatMealAnalysis;

                  // ── Cheat Meal Analyzer Card ──────────────────────────────
                  if (cheatData && msg.role === 'model') {
                    const consumed = cheatData.caloriesConsumedToday || 0;
                    const goal = cheatData.calorieGoal || 2000;
                    const remaining = cheatData.caloriesRemaining ?? (goal - consumed);
                    const totalWithMeal = consumed + (cheatData.estimatedCalories || 0);
                    const budgetPct = Math.min((totalWithMeal / goal) * 100, 100);
                    const isOver = remaining < 0;
                    const isClose = remaining >= 0 && remaining <= 200;

                    const SUGGESTION_ICONS = {
                      protein:  { icon: <Zap className="h-3.5 w-3.5" />,        bg: 'bg-blue-500/15',   border: 'border-blue-500/25',   text: 'text-blue-400' },
                      fiber:    { icon: <Heart className="h-3.5 w-3.5" />,       bg: 'bg-emerald-500/15',border: 'border-emerald-500/25', text: 'text-emerald-400' },
                      water:    { icon: <Droplets className="h-3.5 w-3.5" />,    bg: 'bg-cyan-500/15',   border: 'border-cyan-500/25',   text: 'text-cyan-400' },
                      activity: { icon: <Footprints className="h-3.5 w-3.5" />,  bg: 'bg-purple-500/15', border: 'border-purple-500/25', text: 'text-purple-400' },
                      default:  { icon: <Sparkles className="h-3.5 w-3.5" />,    bg: 'bg-gold/10',       border: 'border-gold/20',       text: 'text-gold' },
                    };

                    const budgetBarColor = isOver ? 'bg-red-500' : isClose ? 'bg-amber-400' : 'bg-emerald-400';
                    const budgetTextColor = isOver ? 'text-red-400' : isClose ? 'text-amber-400' : 'text-emerald-400';

                    return (
                      <div key={msg._id} className="flex items-start gap-2.5 justify-start">
                        {/* Coach avatar */}
                        <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                          <Brain className="h-3.5 w-3.5" />
                        </div>

                        <div className="max-w-[88%] md:max-w-[72%] space-y-2">
                          {/* ── Main Analysis Card ── */}
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35 }}
                            className="rounded-2xl rounded-tl-none overflow-hidden shadow-xl border border-orange-500/20 bg-navy-light"
                          >
                            {/* Header */}
                            <div className="bg-gradient-to-r from-orange-600/20 via-red-600/10 to-transparent px-4 py-3 flex items-center justify-between border-b border-orange-500/15">
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-lg bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
                                  <Cookie className="h-3.5 w-3.5 text-orange-400" />
                                </div>
                                <div>
                                  <span className="text-[9px] font-black uppercase tracking-widest text-orange-400">Cheat Meal Analyzed</span>
                                  <p className="text-xs font-black text-snow leading-tight">{cheatData.mealName || 'Cheat Meal'}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 text-[9px] font-bold text-snow-dim bg-navy/40 border border-gold/10 px-2 py-1 rounded-lg">
                                {isOver ? <TrendingUp className="h-3 w-3 text-red-400" /> : <TrendingDown className="h-3 w-3 text-emerald-400" />}
                                <span className={isOver ? 'text-red-400' : 'text-emerald-400'}>{isOver ? 'Over Budget' : 'In Budget'}</span>
                              </div>
                            </div>

                            <div className="px-4 py-3 space-y-3">
                              {/* Macro Grid */}
                              <div className="grid grid-cols-5 gap-1.5 text-center">
                                {[
                                  { label: 'Calories', value: `${cheatData.estimatedCalories ?? 0}`, unit: 'kcal', color: 'text-orange-400' },
                                  { label: 'Protein',  value: `${cheatData.estimatedProtein ?? 0}`,  unit: 'g',    color: 'text-blue-400' },
                                  { label: 'Carbs',    value: `${cheatData.estimatedCarbs ?? 0}`,    unit: 'g',    color: 'text-amber-400' },
                                  { label: 'Fat',      value: `${cheatData.estimatedFat ?? 0}`,      unit: 'g',    color: 'text-rose-400' },
                                  { label: 'Fiber',    value: `${cheatData.estimatedFiber ?? 0}`,    unit: 'g',    color: 'text-emerald-400' },
                                ].map((m, i) => (
                                  <div key={i} className="bg-navy/40 rounded-xl px-1 py-2 border border-gold/5">
                                    <p className="text-[8px] font-bold text-snow-dim uppercase tracking-wider">{m.label}</p>
                                    <p className={`text-xs font-black mt-0.5 ${m.color}`}>{m.value}<span className="text-[8px] font-normal text-snow-dim ml-0.5">{m.unit}</span></p>
                                  </div>
                                ))}
                              </div>

                              {/* Daily Budget Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[9px] font-semibold">
                                  <span className="text-snow-dim uppercase tracking-wider">Daily Budget</span>
                                  <span className={budgetTextColor}>
                                    {isOver
                                      ? `${Math.abs(remaining)} kcal over`
                                      : `${remaining} kcal remaining`}
                                  </span>
                                </div>
                                <div className="h-2 w-full bg-navy/60 rounded-full overflow-hidden border border-gold/5">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${budgetPct}%` }}
                                    transition={{ duration: 0.7, ease: 'easeOut' }}
                                    className={`h-full rounded-full ${budgetBarColor}`}
                                  />
                                </div>
                                <div className="flex justify-between text-[8px] text-snow-dim/60">
                                  <span>{totalWithMeal} kcal consumed</span>
                                  <span>Goal: {goal} kcal</span>
                                </div>
                              </div>

                              {/* Suggestions */}
                              {Array.isArray(cheatData.suggestions) && cheatData.suggestions.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[9px] font-black text-snow-dim uppercase tracking-widest">Balance the rest of your day</p>
                                  {cheatData.suggestions.map((s, i) => {
                                    const style = (s && s.icon && SUGGESTION_ICONS[s.icon]) || SUGGESTION_ICONS.default;
                                    const text = typeof s === 'string' ? s : (s && s.text) || '';
                                    if (!text) return null;
                                    return (
                                      <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -6 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.1 * i, duration: 0.3 }}
                                        className={`flex items-start gap-2 rounded-xl px-3 py-2 border ${style.bg} ${style.border}`}
                                      >
                                        <span className={`shrink-0 mt-0.5 ${style.text}`}>{style.icon}</span>
                                        <p className="text-[10px] text-snow/80 leading-snug">{text}</p>
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Motivational Note */}
                              {cheatData.motivationalNote && (
                                <div className="flex items-start gap-2 border-t border-gold/10 pt-2.5">
                                  <Flame className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                                  <p className="text-[10px] italic text-gold/90 leading-relaxed">{cheatData.motivationalNote}</p>
                                </div>
                              )}

                              {/* Log to Tracker Button */}
                              <div className="flex justify-end pt-2 border-t border-gold/10 mt-2">
                                {cheatData.isLogged ? (
                                  <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 py-1.5 px-4 rounded-xl text-[10px] font-bold shadow-md">
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Logged to Calorie Counter</span>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => handleLogToTracker(msg._id, cheatData)}
                                    className="flex items-center gap-1.5 bg-gold hover:bg-gold-hover text-navy text-[10px] font-extrabold py-2 px-4 rounded-xl shadow-lg transition-colors cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Log to Tracker</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </motion.div>

                          {/* ── Conversational AI reply below the card ── */}
                          {msg.content && (
                            <div className="rounded-2xl rounded-tl-none px-4 py-3 text-xs leading-relaxed shadow-sm bg-navy-light border border-gold/10 text-snow font-medium">
                              <ReactMarkdown
                                components={{
                                  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                  ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                                  ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                                  li: ({ children }) => <li>{children}</li>,
                                  strong: ({ children }) => <strong className="font-black text-gold">{children}</strong>,
                                  em: ({ children }) => <em className="text-snow-dim">{children}</em>,
                                }}
                              >
                                {msg.content}
                              </ReactMarkdown>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (analysis && msg.role === 'model' && (analysis.confidence !== undefined || analysis.message || analysis.foodName)) {
                    const hasLog = analysis.isLogged;
                    const confidence = analysis.confidence || 0;
                    const isFood = analysis.isFood !== false && confidence >= 0.5 && (analysis.calories || 0) > 0;

                    if (!isFood) {
                      const nonFoodText = analysis.message || (analysis.foodName
                        ? `The uploaded image appears to show ${analysis.foodName}, which is not a food item. Please upload a clear photo of your meal to calculate calories and macros.`
                        : "I couldn't identify any food items in this photo. Please ensure it's clear, well-lit, and contains a visible meal.");

                      return (
                        <div
                          key={msg._id}
                          className="flex items-start gap-2.5 justify-start"
                        >
                          <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                            <Brain className="h-3.5 w-3.5" />
                          </div>
                          <div className="max-w-[88%] sm:max-w-[82%] md:max-w-[75%] space-y-1">
                            <div className="rounded-2xl px-4 py-3.5 text-xs leading-relaxed shadow-sm bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 dark:border-amber-500/25 text-snow rounded-tl-none font-medium space-y-2">
                              <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400 border-b border-amber-500/20 pb-2">
                                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                <span className="text-[11px] uppercase tracking-wider font-extrabold">Not a Food Item</span>
                              </div>
                              <p className="text-slate-700 dark:text-snow-dim leading-relaxed font-normal">{nonFoodText}</p>
                            </div>
                            {hasSpeechSyn && (
                              <div className="flex items-center justify-start pl-1 pt-0.5">
                                <SpeakerControls messageId={msg._id} text={nonFoodText} />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }

                    const speechText = `Here is your food estimate: ${analysis.foodName}. Serving size ${analysis.servingSize || 'standard'}. It has ${analysis.calories} calories, ${analysis.protein} grams of protein, ${analysis.carbs} grams of carbohydrates, and ${analysis.fat} grams of fat.`;

                    return (
                      <div
                        key={msg._id}
                        className="flex items-start gap-2.5 justify-start"
                      >
                        <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                          <Brain className="h-3.5 w-3.5" />
                        </div>

                        <div className="max-w-[92%] sm:max-w-[85%] md:max-w-[75%] rounded-2xl p-4 sm:p-5 text-xs leading-relaxed shadow-lg bg-navy-light border border-gold/20 rounded-tl-none space-y-3.5">
                          {/* Header / Badges Row */}
                          <div className="flex items-center gap-2 border-b border-gold/10 pb-2.5">
                            <span className="text-[9px] sm:text-[10px] bg-gold/10 text-gold border border-gold/20 px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wider whitespace-nowrap">
                              Visual Food Estimate
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-bold text-snow-dim bg-navy/40 px-2 py-0.5 rounded-full border border-gold/10 uppercase tracking-wider whitespace-nowrap">
                              {Math.round(confidence * 100)}% Match
                            </span>
                          </div>

                          {/* Food Title & Serving Info */}
                          <div>
                            <h4 className="text-base sm:text-lg font-black text-snow leading-snug">{analysis.foodName}</h4>
                            {analysis.servingSize && (
                              <p className="text-xs text-snow-dim mt-0.5 font-medium">
                                Est. Serving: <span className="text-gold font-bold">{analysis.servingSize}</span>
                              </p>
                            )}
                          </div>

                          <div className="text-[10px] text-gold/80 bg-gold/5 border border-gold/10 px-3 py-2 rounded-lg leading-snug">
                            <strong>* ESTIMATE ONLY:</strong> Calories/macros are visually calculated guesses.
                          </div>

                          <div className="grid grid-cols-5 gap-2 text-center bg-navy/30 p-3 rounded-xl border border-gold/5">
                            <div>
                              <p className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Calories</p>
                              <p className="text-sm font-black text-gold mt-0.5">{analysis.calories} kcal</p>
                            </div>
                            <div className="border-l border-gold/10">
                              <p className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Protein</p>
                              <p className="text-sm font-black text-snow mt-0.5">{analysis.protein}g</p>
                            </div>
                            <div className="border-l border-gold/10">
                              <p className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Carbs</p>
                              <p className="text-sm font-black text-snow mt-0.5">{analysis.carbs}g</p>
                            </div>
                            <div className="border-l border-gold/10">
                              <p className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Fat</p>
                              <p className="text-sm font-black text-snow mt-0.5">{analysis.fat}g</p>
                            </div>
                            <div className="border-l border-gold/10">
                              <p className="text-[9px] font-bold text-snow-dim uppercase tracking-wider">Fiber</p>
                              <p className="text-sm font-black text-snow mt-0.5">{analysis.fiber ?? 0}g</p>
                            </div>
                          </div>

                          {/* Footer Action Row */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-gold/10">
                            {hasSpeechSyn ? (
                              <SpeakerControls messageId={msg._id} text={speechText} />
                            ) : <div />}

                            {hasLog ? (
                              <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 py-1.5 px-3.5 rounded-xl text-[10px] font-bold shadow-md">
                                <Check className="h-3.5 w-3.5" />
                                <span>Logged to Tracker</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleLogToTracker(msg._id, analysis)}
                                className="flex items-center gap-1.5 bg-gold hover:bg-gold-hover text-navy text-[10px] font-extrabold py-2 px-3.5 rounded-xl shadow-lg transition-colors cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Log to Tracker</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg._id}
                      className={`flex items-start gap-2 sm:gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {/* Coach avatar */}
                      {!isUser && (
                        <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                          <Brain className="h-3.5 w-3.5" />
                        </div>
                      )}

                      <div className="max-w-[88%] sm:max-w-[82%] md:max-w-[75%] space-y-1">
                        <div className={`rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed shadow-sm
                        ${isUser
                            ? 'bg-gold text-navy font-bold rounded-tr-none'
                            : 'bg-navy-light border border-gold/10 text-snow font-medium rounded-tl-none'
                          }`}
                        >
                          {isUser ? (
                            msg.mediaData ? (
                              <div className="space-y-1">
                                <img
                                  src={msg.mediaData}
                                  alt="Uploaded Food"
                                  className="max-w-[180px] max-h-[180px] object-cover rounded-xl border border-navy/20 shadow-md"
                                />
                                <p className="text-[9px] text-navy/60 text-right mt-1 font-bold">Food Photo</p>
                              </div>
                            ) : (
                              <p className="whitespace-pre-wrap">{msg.content}</p>
                            )
                          ) : (
                            <ReactMarkdown
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                                li: ({ children }) => <li className="mb-0.5">{children}</li>,
                                strong: ({ children }) => <strong className="font-bold text-gold">{children}</strong>,
                                a: ({ href, children }) => <a href={href} className="text-gold underline hover:text-gold-hover" target="_blank" rel="noopener noreferrer">{children}</a>,
                                code: ({ children }) => <code className="bg-navy px-1.5 py-0.5 rounded font-mono text-[11px] text-gold">{children}</code>
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          )}
                        </div>

                        {/* Coach Message Actions (Speaker Controls) */}
                        {!isUser && hasSpeechSyn && (
                          <div className="flex items-center justify-start pl-1 pt-0.5">
                            <SpeakerControls messageId={msg._id} text={msg.content} />
                          </div>
                        )}
                      </div>

                      {/* User avatar */}
                      {isUser && (
                        <div className="h-7 w-7 rounded-lg bg-gold/15 border border-gold/35 flex items-center justify-center text-gold shrink-0 mt-0.5">
                          <User className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {sendingMessage && (
                  <div className="flex items-start gap-2.5 justify-start">
                    <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                      <Brain className="h-3.5 w-3.5" />
                    </div>
                    <div className="bg-navy-light border border-gold/10 text-snow-dim font-medium rounded-2xl rounded-tl-none px-4 py-3 text-xs flex items-center gap-2 shadow-sm">
                      <span className="h-2 w-2 rounded-full bg-gold animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="h-2 w-2 rounded-full bg-gold animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="h-2 w-2 rounded-full bg-gold animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      {analyzingImage && <span className="ml-1 text-[10px]">Analyzing food photo...</span>}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {/* Active Speech / Listening status bars */}
          {micState === 'listening' && (
            <div className="px-4 py-2.5 bg-red-500/10 border-t border-red-500/20 flex items-center justify-between text-xs text-red-200">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
                <span className="font-bold text-red-400">Listening...</span>
              </div>
              {/* Bouncing audio waveform */}
              <div className="flex items-end gap-[3px] h-3.5 pr-2">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <motion.div
                    key={bar}
                    className="w-[2px] bg-red-400 rounded-full"
                    animate={{ height: ["20%", "100%", "20%"] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.4 + bar * 0.1,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {speakingMessageId && (
            <div className="px-4 py-2 bg-gold/10 border-t border-gold/15 flex items-center justify-between text-[11px] text-snow">
              <div className="flex items-center gap-2">
                <Equalizer />
                <span className="font-semibold text-gold animate-pulse">
                  {isSpeechPaused ? 'AI speech paused...' : 'AI is speaking...'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {isSpeechPaused ? (
                  <button
                    type="button"
                    onClick={resumeSpeech}
                    className="p-1 text-gold hover:text-gold-hover hover:bg-gold/10 rounded animate-none"
                    title="Resume voice playback"
                    aria-label="Resume voice playback"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={pauseSpeech}
                    className="p-1 text-gold hover:text-gold-hover hover:bg-gold/10 rounded animate-none"
                    title="Pause voice playback"
                    aria-label="Pause voice playback"
                  >
                    <Pause className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded animate-none"
                  title="Stop voice playback"
                  aria-label="Stop voice playback"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Selected Image Preview Panel */}
          <AnimatePresence>
            {selectedImage && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: 6 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                className="px-3 sm:px-4 pt-3 pb-1 bg-navy-light/40 border-t border-gold/10 overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 p-2.5 sm:p-3 rounded-2xl bg-navy-card/90 border border-gold/25 shadow-xl backdrop-blur-md">
                  {/* Top / Left Section: Thumbnail + File Info + Mobile Quick Action Buttons */}
                  <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative shrink-0">
                        <img
                          src={selectedImage.previewUrl}
                          alt="Selected meal photo preview"
                          className="h-11 w-11 sm:h-12 sm:w-12 object-cover rounded-xl border border-gold/30 shadow-md ring-1 ring-gold/10"
                        />
                        <span className="absolute -top-1.5 -right-1.5 bg-gold text-navy text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full shadow-md tracking-wider">
                          {selectedImage.source === 'camera' ? 'Camera' : 'Gallery'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-bold text-snow truncate">{selectedImage.name}</p>
                        <p className="text-[11px] text-snow-dim truncate flex items-center gap-1.5 mt-0.5">
                          <span className="text-snow-dim font-medium">{(selectedImage.size / (1024 * 1024)).toFixed(2)} MB</span>
                          <span className="text-gold/40">•</span>
                          <span className="text-gold font-medium truncate">Ready for AI analysis</span>
                        </p>
                      </div>
                    </div>

                    {/* Mobile-only compact action icon buttons */}
                    <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedImage.source === 'camera') {
                            handleTriggerCamera();
                          } else {
                            handleTriggerGallery();
                          }
                        }}
                        disabled={analyzingImage || sendingMessage}
                        className="p-2 bg-navy-light/70 hover:bg-navy-light text-snow-dim hover:text-gold rounded-xl border border-gold/15 transition-all cursor-pointer disabled:opacity-50"
                        title="Retake or choose different photo"
                        aria-label="Retake or choose different photo"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSelectedImage}
                        disabled={analyzingImage || sendingMessage}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl border border-red-500/20 transition-all cursor-pointer disabled:opacity-50"
                        title="Remove photo"
                        aria-label="Remove photo"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Actions: Full-width button on mobile, inline button group on desktop */}
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    {/* Desktop Retry / Change Photo */}
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedImage.source === 'camera') {
                          handleTriggerCamera();
                        } else {
                          handleTriggerGallery();
                        }
                      }}
                      disabled={analyzingImage || sendingMessage}
                      className="hidden sm:flex px-3 py-2 bg-navy-light/70 hover:bg-navy-light text-snow-dim hover:text-gold rounded-xl border border-gold/15 text-xs font-semibold items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Retake or choose different photo"
                      aria-label="Retake or choose different photo"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span className="text-[11px]">Retake</span>
                    </button>

                    {/* Desktop Remove / Discard */}
                    <button
                      type="button"
                      onClick={handleRemoveSelectedImage}
                      disabled={analyzingImage || sendingMessage}
                      className="hidden sm:flex px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl border border-red-500/20 text-xs font-semibold items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Remove photo"
                      aria-label="Remove photo"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span className="text-[11px]">Remove</span>
                    </button>

                    {/* Analyze Photo Action Button */}
                    <button
                      type="button"
                      onClick={() => executeAnalyzeImage(selectedImage.file)}
                      disabled={analyzingImage || sendingMessage}
                      className="w-full sm:w-auto py-2.5 sm:py-2 px-4 bg-gradient-to-r from-gold to-gold-hover hover:from-gold-hover hover:to-gold text-navy font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-gold/15 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                      aria-label="Analyze food photo"
                    >
                      {analyzingImage ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          <span className="text-xs font-bold">Analyzing Nutrients...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span className="text-xs font-bold">Analyze Food Photo</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Input Text Form */}
          <form onSubmit={handleSendMessage} className="p-3 sm:p-4 border-t border-gold/10 bg-navy-light/10 flex gap-2 items-end min-w-0 w-full relative">
            {/* Hidden native inputs for Camera capture and Gallery selection */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              id="food-photo-camera"
              className="hidden"
              onChange={(e) => handleImageSelected(e, 'camera')}
              disabled={sendingMessage || loadingChat || analyzingImage}
              aria-label="Capture photo with camera"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              id="food-photo-gallery"
              className="hidden"
              onChange={(e) => handleImageSelected(e, 'gallery')}
              disabled={sendingMessage || loadingChat || analyzingImage}
              aria-label="Choose photo from gallery"
            />

            {/* Photo Action Button with Popover Menu */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowPhotoMenu(prev => !prev)}
                disabled={sendingMessage || loadingChat || analyzingImage}
                className={`h-10 w-10 sm:h-[42px] sm:w-[42px] bg-navy-light/45 hover:bg-navy-light/75 text-gold border border-gold/10 hover:border-gold/25 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-lg shadow-gold/5 hover:scale-105 active:scale-95 ${
                  (sendingMessage || loadingChat || analyzingImage) ? 'opacity-50 pointer-events-none' : ''
                } ${showPhotoMenu ? 'border-gold/50 bg-navy-light/80 text-gold-hover ring-1 ring-gold/30' : ''}`}
                title="Add photo for meal analysis (Camera / Gallery)"
                aria-label="Add photo for meal analysis"
                aria-haspopup="true"
                aria-expanded={showPhotoMenu}
              >
                <Camera className="h-4 w-4" />
              </button>

              {/* Camera / Gallery Choice Menu Popover */}
              <AnimatePresence>
                {showPhotoMenu && (
                  <motion.div
                    ref={photoMenuRef}
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-full left-0 mb-2.5 w-56 glass-panel bg-navy-light/95 border border-gold/25 rounded-2xl p-2 shadow-2xl z-30 space-y-1 backdrop-blur-xl"
                    role="menu"
                    aria-label="Photo selection options"
                  >
                    <div className="px-2.5 py-1.5 border-b border-gold/10">
                      <p className="text-[10px] font-black uppercase tracking-wider text-gold">Analyze Food Photo</p>
                      <p className="text-[9px] text-snow-dim leading-tight">Instant calorie & macro breakdown</p>
                    </div>

                    {/* Take Photo with Device Camera */}
                    <button
                      type="button"
                      onClick={handleTriggerCamera}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-snow hover:text-gold hover:bg-gold/10 rounded-xl transition-all text-left group cursor-pointer focus:outline-none focus:ring-1 focus:ring-gold/50"
                      role="menuitem"
                      aria-label="Take photo with camera"
                    >
                      <div className="h-7 w-7 rounded-lg bg-gold/10 group-hover:bg-gold/20 text-gold flex items-center justify-center shrink-0 transition-colors border border-gold/15">
                        <Camera className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-bold text-snow group-hover:text-gold">Take Photo</div>
                        <div className="text-[9px] text-snow-dim group-hover:text-snow-dim/90">Use device camera</div>
                      </div>
                    </button>

                    {/* Choose from Media Gallery */}
                    <button
                      type="button"
                      onClick={handleTriggerGallery}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-snow hover:text-gold hover:bg-gold/10 rounded-xl transition-all text-left group cursor-pointer focus:outline-none focus:ring-1 focus:ring-gold/50"
                      role="menuitem"
                      aria-label="Choose photo from gallery"
                    >
                      <div className="h-7 w-7 rounded-lg bg-navy-card group-hover:bg-gold/20 text-gold flex items-center justify-center shrink-0 transition-colors border border-gold/10">
                        <ImageIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-bold text-snow group-hover:text-gold">Choose from Gallery</div>
                        <div className="text-[9px] text-snow-dim group-hover:text-snow-dim/90">Select from photo library</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {hasSpeechRec ? (
              <button
                type="button"
                onClick={handleMicClick}
                disabled={sendingMessage || loadingChat}
                className={`h-10 w-10 sm:h-[42px] sm:w-[42px] rounded-xl border transition-all flex items-center justify-center shrink-0 shadow-lg hover:scale-105 active:scale-95 cursor-pointer relative ${micState === 'listening'
                    ? 'bg-red-500/20 text-red-500 border-red-500/35 animate-pulse'
                    : micState === 'processing'
                      ? 'bg-gold/20 text-gold border-gold/35 cursor-wait'
                      : 'bg-navy-light/45 hover:bg-navy-light/75 text-gold border border-gold/10 hover:border-gold/25'
                  } ${(sendingMessage || loadingChat) ? 'opacity-50 pointer-events-none' : ''}`}
                title={
                  micState === 'listening'
                    ? 'Stop listening'
                    : micState === 'processing'
                      ? 'Processing speech...'
                      : 'Start voice input (Speech-to-Text)'
                }
                aria-label="Microphone input"
              >
                {micState === 'listening' ? (
                  <div className="relative">
                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    <Mic className="h-4 w-4" />
                  </div>
                ) : micState === 'processing' ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-gold" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={true}
                className="h-10 w-10 sm:h-[42px] sm:w-[42px] bg-navy-light/25 text-snow-dim/45 border border-gold/5 rounded-xl flex items-center justify-center shrink-0 cursor-not-allowed"
                title="Voice input is not supported in this browser."
                aria-label="Voice input not supported"
              >
                <MicOff className="h-4 w-4" />
              </button>
            )}

            <textarea
              ref={textareaRef}
              rows={1}
              placeholder={
                micState === 'listening'
                  ? "Listening..."
                  : "Ask anything..."
              }
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sendingMessage || loadingChat}
              className="flex-1 min-w-0 glass-input px-3.5 sm:px-4 py-2.5 rounded-xl text-snow text-xs leading-5 focus:outline-none disabled:opacity-50 resize-none max-h-36 overflow-y-auto placeholder:text-snow-dim/45"
            />
            <button
              type="submit"
              disabled={(!inputMessage.trim() && !selectedImage) || sendingMessage || loadingChat || analyzingImage}
              className="h-10 w-10 sm:h-[42px] sm:w-[42px] bg-gold hover:bg-gold-hover text-navy rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center shrink-0 shadow-lg shadow-gold/5 cursor-pointer"
              title={selectedImage ? "Analyze selected photo" : "Send message"}
              aria-label={selectedImage ? "Analyze selected photo" : "Send message"}
            >
              {analyzingImage ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>

        {/* Live Camera Viewfinder Modal */}
        <AnimatePresence>
          {isCameraOpen && (
            <div className="fixed inset-0 bg-navy/90 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 overscroll-contain">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-lg bg-navy-card border border-gold/25 rounded-3xl overflow-hidden shadow-2xl flex flex-col relative"
              >
                {/* Header */}
                <div className="px-4 py-3 bg-navy-light/60 border-b border-gold/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-gold/15 border border-gold/25 flex items-center justify-center text-gold">
                      <Camera className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-snow">Take Meal Photo</h3>
                      <p className="text-[9px] text-snow-dim">Frame your food clearly for accurate macro estimation</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeLiveCamera}
                    className="p-1.5 text-snow-dim hover:text-snow hover:bg-navy-light rounded-xl transition-colors cursor-pointer"
                    aria-label="Close camera"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Viewfinder Screen */}
                <div className="relative bg-black aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${cameraFacingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                  />

                  {/* Loading spinner */}
                  {isCameraStarting && (
                    <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-2 text-gold z-10">
                      <RefreshCw className="h-7 w-7 animate-spin" />
                      <p className="text-xs font-semibold text-snow">Starting camera...</p>
                    </div>
                  )}

                  {/* Camera Error Display */}
                  {cameraError && (
                    <div className="absolute inset-0 bg-black/90 p-6 flex flex-col items-center justify-center text-center gap-3 z-20">
                      <AlertCircle className="h-10 w-10 text-red-400" />
                      <p className="text-xs text-snow max-w-xs">{cameraError}</p>
                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => openLiveCamera(cameraFacingMode)}
                          className="px-3.5 py-1.5 bg-navy-light hover:bg-navy-light/80 text-gold border border-gold/20 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                        >
                          Try Again
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            closeLiveCamera();
                            handleTriggerGallery();
                          }}
                          className="px-3.5 py-1.5 bg-gold hover:bg-gold-hover text-navy rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          Choose from Gallery
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Framing Overlay (Gold corner brackets) */}
                  {!isCameraStarting && !cameraError && (
                    <div className="absolute inset-6 sm:inset-10 pointer-events-none border-2 border-dashed border-gold/40 rounded-2xl flex flex-col justify-between p-2">
                      <div className="flex justify-between">
                        <span className="w-4 h-4 border-t-2 border-l-2 border-gold" />
                        <span className="w-4 h-4 border-t-2 border-r-2 border-gold" />
                      </div>
                      <p className="text-center text-[10px] text-gold/80 bg-navy/60 backdrop-blur-sm px-2.5 py-1 rounded-full mx-auto font-medium">
                        Center your meal plate
                      </p>
                      <div className="flex justify-between">
                        <span className="w-4 h-4 border-b-2 border-l-2 border-gold" />
                        <span className="w-4 h-4 border-b-2 border-r-2 border-gold" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Shutter & Controls Toolbar */}
                <div className="p-4 bg-navy-light/40 border-t border-gold/10 flex items-center justify-around">
                  {/* Switch Front/Back Camera */}
                  <button
                    type="button"
                    onClick={toggleCameraFacingMode}
                    disabled={isCameraStarting || !!cameraError}
                    className="p-3 bg-navy-light hover:bg-navy-light/80 text-snow-dim hover:text-gold rounded-2xl border border-gold/10 transition-all cursor-pointer disabled:opacity-40"
                    title="Switch front / rear camera"
                    aria-label="Switch front / rear camera"
                  >
                    <RefreshCw className="h-5 w-5" />
                  </button>

                  {/* Main Shutter Capture Button */}
                  <button
                    type="button"
                    onClick={capturePhotoFromStream}
                    disabled={isCameraStarting || !!cameraError}
                    className="h-16 w-16 rounded-full bg-gold hover:bg-gold-hover text-navy border-4 border-navy flex items-center justify-center shadow-xl shadow-gold/25 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                    title="Capture Photo"
                    aria-label="Capture Photo"
                  >
                    <div className="h-12 w-12 rounded-full border-2 border-navy flex items-center justify-center">
                      <Camera className="h-6 w-6" />
                    </div>
                  </button>

                  {/* Cancel Button */}
                  <button
                    type="button"
                    onClick={closeLiveCamera}
                    className="p-3 bg-navy-light hover:bg-navy-light/80 text-snow-dim hover:text-red-400 rounded-2xl border border-gold/10 transition-all cursor-pointer"
                    title="Cancel"
                    aria-label="Cancel camera capture"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Conversation Custom Confirmation Modal */}
        <AnimatePresence>
          {showDeleteConfirm && (
            <div className="fixed inset-0 bg-navy/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-sm glass-panel p-6 rounded-2xl relative border border-gold/25 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain"
              >
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeletingConvId(null);
                  }}
                  className="absolute top-4 right-4 text-snow-dim hover:text-snow cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>

                <h3 className="text-lg font-bold text-snow">Delete Conversation</h3>
                <p className="text-xs text-snow-dim">Are you sure you want to delete this conversation? All messages in this chat will be permanently removed.</p>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeletingConvId(null);
                    }}
                    className="px-4 py-2 bg-navy-light/45 text-snow-dim rounded-xl hover:bg-navy-light/65 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={executeDeleteConversation}
                    className="px-4 py-2 bg-red-500/15 dark:bg-red-950/20 border border-red-500/30 dark:border-red-500/20 hover:border-red-500/50 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-500/25 font-bold rounded-xl text-xs transition-all cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
