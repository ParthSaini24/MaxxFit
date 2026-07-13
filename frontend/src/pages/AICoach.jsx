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
  Check,
  Plus
} from 'lucide-react';
import api from '../services/api';
import ReactMarkdown from 'react-markdown';
import BrandedLoader from '../components/BrandedLoader';

export default function AICoach() {
  const [insights, setInsights] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  
  const [loadingInsights, setLoadingInsights] = useState(true);
  const [loadingChat, setLoadingChat] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const chatEndRef = useRef(null);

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

  // Fetch Chat History
  const fetchChatHistory = async () => {
    setLoadingChat(true);
    try {
      const res = await api.get('/ai-coach/chat');
      if (res.data.success) {
        setChatHistory(res.data.history || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingChat(false);
    }
  };

  useEffect(() => {
    fetchInsights();
    fetchChatHistory();
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, sendingMessage]);

  // Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMessageText = inputMessage.trim();
    setInputMessage('');
    setSendingMessage(true);
    setErrorMsg('');

    // Optimistically add user message to history
    const tempUserMsg = {
      _id: Date.now().toString(),
      role: 'user',
      content: userMessageText,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, tempUserMsg]);

    try {
      const res = await api.post('/ai-coach/chat', { message: userMessageText });
      if (res.data.success) {
        // Replace history with official database record or append coach message
        if (res.data.coachMessage) {
          setChatHistory(prev => {
            // Remove the optimistic user message and append the backend saved ones
            const filtered = prev.filter(m => m._id !== tempUserMsg._id);
            return [...filtered, res.data.userMessage, res.data.coachMessage];
          });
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
  
  // Handle Food Photo Upload with Canvas Compression
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSendingMessage(true);
    setAnalyzingImage(true);
    setErrorMsg('');

    // Optimistically add user upload placeholder message to history
    const tempUserMsg = {
      _id: Date.now().toString(),
      role: 'user',
      content: '[Uploading Food Photo...]',
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, tempUserMsg]);

    try {
      // Compress image client side using canvas
      const compressed = await compressImage(file);

      // Send to backend endpoint
      const res = await api.post('/ai-coach/analyze-image', {
        image: compressed.base64,
        mimeType: compressed.mimeType
      });

      if (res.data.success) {
        setChatHistory(prev => {
          // Remove optimistic message
          const filtered = prev.filter(m => m._id !== tempUserMsg._id);
          return [...filtered, res.data.userMessage, res.data.coachMessage];
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to analyze image.');
      setChatHistory(prev => prev.filter(m => m._id !== tempUserMsg._id));
    } finally {
      setSendingMessage(false);
      setAnalyzingImage(false);
      // Clear file input value
      e.target.value = '';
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

  // Log visual analysis estimate to daily log using POST /api/calorie/log
  const handleLogToTracker = async (messageId, analysis) => {
    setErrorMsg('');
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      
      // Log to Calorie Counter
      const logRes = await api.post('/calorie/log', {
        date: todayStr,
        customFood: {
          name: analysis.foodName,
          calories: analysis.calories,
          protein: analysis.protein,
          carbs: analysis.carbs,
          fat: analysis.fat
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

  // Clear Chat History
  const handleClearHistory = () => {
    setShowClearConfirm(true);
  };

  const executeClearHistory = async () => {
    setErrorMsg('');
    try {
      const res = await api.delete('/ai-coach/chat');
      if (res.data.success) {
        setChatHistory([]);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to clear chat history.');
    }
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
            className="bg-red-950/40 border border-red-500/20 text-red-200 p-3 rounded-lg text-sm flex items-center gap-2"
          >
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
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
                No insights logged today yet. Update your calories, sleep, or workout logs to generate advice!
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Chat Engine */}
      <div className="glass-panel rounded-2xl border border-gold/15 overflow-hidden flex flex-col h-[500px]">
        {/* Chat Panel Header */}
        <div className="px-6 py-4 border-b border-gold/10 flex items-center justify-between bg-navy-light/20">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-gold/15 rounded-lg flex items-center justify-center text-gold">
              <Brain className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-snow">Coach Chat</h4>
              <p className="text-[10px] text-snow-dim">Ask questions about your calories, workouts, or recovery trends</p>
            </div>
          </div>

          {chatHistory.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="p-2 text-snow-dim hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
              title="Clear Conversation"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dialog Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-navy/35">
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
                      "Am I hitting my daily sleep and water target?",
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

                if (analysis && msg.role === 'model' && (analysis.confidence !== undefined || analysis.message)) {
                  const hasLog = analysis.isLogged;
                  const confidence = analysis.confidence || 0;

                  if (confidence < 0.5) {
                    return (
                      <div 
                        key={msg._id} 
                        className="flex items-start gap-2.5 justify-start"
                      >
                        <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                          <Brain className="h-3.5 w-3.5" />
                        </div>
                        <div className="max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm bg-red-950/20 border border-red-500/20 text-red-200 rounded-tl-none font-medium">
                          <div className="flex items-center gap-1.5 font-bold mb-1 text-red-400">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>Analysis Failed</span>
                          </div>
                          <p>{analysis.message || "I couldn't confidently identify any food items in this photo. Please ensure it's clear, well-lit, and contains a visible meal."}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div 
                      key={msg._id} 
                      className="flex items-start gap-2.5 justify-start"
                    >
                      <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                        <Brain className="h-3.5 w-3.5" />
                      </div>
                      
                      <div className="max-w-[85%] md:max-w-[70%] rounded-2xl px-5 py-4 text-xs leading-relaxed shadow-lg bg-navy-light border border-gold/20 rounded-tl-none space-y-4">
                        <div className="flex items-start justify-between border-b border-gold/10 pb-2">
                          <div>
                            <span className="text-[9px] bg-gold/10 text-gold border border-gold/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                              Visual Food Estimate
                            </span>
                            <h4 className="text-sm font-black text-snow mt-1.5">{analysis.foodName}</h4>
                            <p className="text-[10px] text-snow-dim mt-0.5 font-medium">
                              Est. Serving: <span className="text-gold font-bold">{analysis.servingSize}</span>
                            </p>
                          </div>
                          <div className="text-[9px] font-bold text-snow-dim bg-navy/40 px-2 py-1 rounded border border-gold/5 shrink-0 uppercase tracking-wider">
                            {Math.round(confidence * 100)}% Match
                          </div>
                        </div>

                        <div className="text-[10px] text-gold/80 bg-gold/5 border border-gold/10 px-3 py-2 rounded-lg leading-snug">
                          <strong>* ESTIMATE ONLY:</strong> Calories/macros are visually calculated guesses.
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center bg-navy/30 p-3 rounded-xl border border-gold/5">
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
                        </div>

                        <div className="flex justify-end pt-1">
                          {hasLog ? (
                            <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 py-1.5 px-4 rounded-xl text-[10px] font-bold shadow-md">
                              <Check className="h-3.5 w-3.5" />
                              <span>Logged to Calorie Counter</span>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleLogToTracker(msg._id, analysis)}
                              className="flex items-center gap-1.5 bg-gold hover:bg-gold-hover text-navy text-[10px] font-extrabold py-2 px-4 rounded-xl shadow-lg transition-colors"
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
                    className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {/* Coach avatar */}
                    {!isUser && (
                      <div className="h-7 w-7 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0 mt-0.5">
                        <Brain className="h-3.5 w-3.5" />
                      </div>
                    )}

                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm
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
                          msg.content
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

        {/* Input Text Form */}
        <form onSubmit={handleSendMessage} className="p-4 border-t border-gold/10 bg-navy-light/10 flex gap-2 items-center">
          <input
            type="file"
            accept="image/*"
            id="food-photo-upload"
            className="hidden"
            onChange={handleImageUpload}
            disabled={sendingMessage || loadingChat}
          />
          <label
            htmlFor="food-photo-upload"
            className={`p-3 bg-navy-light/45 hover:bg-navy-light/75 text-gold border border-gold/10 hover:border-gold/25 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-lg shadow-gold/5 hover:scale-105 active:scale-95 ${
              (sendingMessage || loadingChat) ? 'opacity-50 pointer-events-none' : ''
            }`}
            title="Upload food photo for analysis"
          >
            <Camera className="h-4 w-4" />
          </label>
          <input
            type="text"
            placeholder="Type your message to the coach..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={sendingMessage || loadingChat}
            className="flex-1 glass-input px-4 py-3 rounded-xl text-snow text-xs focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || sendingMessage || loadingChat}
            className="p-3 bg-gold hover:bg-gold-hover text-navy rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center shrink-0 shadow-lg shadow-gold/5"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Clear History Custom Modal */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 bg-navy/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm glass-panel p-6 rounded-2xl relative border border-gold/25 space-y-4"
            >
              <button
                onClick={() => setShowClearConfirm(false)}
                className="absolute top-4 right-4 text-snow-dim hover:text-snow"
              >
                <X className="h-5 w-5" />
              </button>
              
              <h3 className="text-lg font-bold text-snow">Clear Chat History</h3>
              <p className="text-xs text-snow-dim">Are you sure you want to clear your conversation history? This action cannot be undone.</p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="px-4 py-2 bg-navy-light/45 text-snow-dim rounded-xl hover:bg-navy-light/65 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setShowClearConfirm(false);
                    await executeClearHistory();
                  }}
                  className="px-4 py-2 bg-red-950/20 border border-red-500/20 hover:border-red-500/50 text-red-400 hover:text-red-300 hover:bg-red-950/40 font-bold rounded-xl text-xs transition-all"
                >
                  Clear History
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
