import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Dumbbell, AlertCircle, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleEmailBlur = () => {
    if (!email) {
      setEmailError('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handlePasswordBlur = () => {
    if (!password) {
      setPasswordError('Password is required');
    } else {
      setPasswordError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validate everything
    let hasError = false;
    
    if (!email) {
      setEmailError('Email is required');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
      hasError = true;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError('Password is required');
      hasError = true;
    } else {
      setPasswordError('');
    }

    if (hasError) return;

    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.isOnboarded) {
        navigate('/dashboard');
      } else {
        navigate('/onboard');
      }
    } catch (err) {
      setError(err || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4 py-12 relative overflow-hidden">
      {/* Dynamic Background elements for premium aesthetic */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gold/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gold/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-panel p-8 rounded-2xl relative z-10 shadow-2xl"
      >
        <div className="flex flex-col items-center mb-8">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="p-3 bg-gold/10 rounded-full text-gold mb-3 border border-gold/20"
          >
            <Dumbbell className="h-8 w-8" />
          </motion.div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Welcome to <span className="text-gold">MaxxFit</span>
          </h2>
          <p className="text-snow-dim mt-2 text-sm">
            Train Smarter. Eat Better. Achieve More.
          </p>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 bg-red-950/50 border border-red-500/30 text-red-200 p-3 rounded-lg text-sm mb-6"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Mail className="h-5 w-5" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                onBlur={handleEmailBlur}
                className={`w-full glass-input pl-10 pr-4 py-3 rounded-lg text-snow text-sm focus:outline-none ${emailError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="you@example.com"
              />
            </div>
            <AnimatePresence>
              {emailError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  {emailError}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Lock className="h-5 w-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                onBlur={handlePasswordBlur}
                className={`w-full glass-input pl-10 pr-10 py-3 rounded-lg text-snow text-sm focus:outline-none ${passwordError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>
            <AnimatePresence>
              {passwordError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  {passwordError}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 px-4 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
            ) : (
              'Sign In'
            )}
          </motion.button>
        </form>

        <p className="mt-8 text-center text-sm text-snow-dim">
          Don't have an account?{' '}
          <Link to="/signup" className="font-semibold text-gold hover:text-gold-hover underline transition-colors">
            Create an Account
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
