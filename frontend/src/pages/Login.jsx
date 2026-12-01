import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Dumbbell, AlertCircle, Eye, EyeOff, RefreshCw, CheckCircle, Loader2 } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import { GoogleLogin } from '@react-oauth/google';
import * as authService from '../services/authService';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState(''); // email blocked for verification
  const [resendStatus, setResendStatus] = useState('idle'); // idle | sending | sent
  const [googleBtnWidth, setGoogleBtnWidth] = useState(320);
  const googleBtnContainerRef = React.useRef(null);

  React.useEffect(() => {
    const updateWidth = () => {
      if (googleBtnContainerRef.current) {
        const measured = googleBtnContainerRef.current.offsetWidth;
        if (measured > 0) {
          const w = Math.min(360, Math.max(200, Math.floor(measured)));
          setGoogleBtnWidth(w);
        }
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleGoogleSuccess = async (idToken) => {
    setError('');
    setLoading(true);
    try {
      const data = await loginWithGoogle(idToken);
      if (data.isOnboarded) {
        navigate('/dashboard');
      } else {
        navigate('/onboard');
      }
    } catch (err) {
      setError(err || 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
      // Detect unverified email — show targeted resend option
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(err.response.data.email || email);
        setError('EMAIL_NOT_VERIFIED');
      } else {
        setUnverifiedEmail('');
        setError(
          err.response?.data?.error ||
          (typeof err === 'string' ? err : err?.request && !err?.response ? 'Unable to reach the server. Please make sure the backend is running.' : err?.message) ||
          'Invalid email or password'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setResendStatus('sending');
    try {
      await authService.resendVerification(unverifiedEmail);
      setResendStatus('sent');
    } catch {
      setResendStatus('idle');
    }
  };

  return (
    <div className="h-screen w-full bg-[#080b12] flex items-center justify-center overflow-hidden">
      {/* Responsive image frame — inset on desktop, full-bleed dimmed on mobile */}
      <div className="relative overflow-hidden w-full h-full flex items-center justify-center px-4 md:w-[92vw] md:h-[92vh] md:rounded-2xl md:p-0">

        {/* Background image */}
        <img
          src={loginBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ objectPosition: '30% center' }}
        />

        {/* All-edges vignette — fades every side and corner into the background colour */}
        <div
          className="absolute inset-0 pointer-events-none hidden md:block z-[1]"
          style={{
            background: [
              'linear-gradient(to right,  rgba(8,11,18,1) 0%, rgba(8,11,18,0) 18%)',
              'linear-gradient(to left,   rgba(8,11,18,1) 0%, rgba(8,11,18,0) 18%)',
              'linear-gradient(to bottom, rgba(8,11,18,1) 0%, rgba(8,11,18,0) 18%)',
              'linear-gradient(to top,    rgba(8,11,18,1) 0%, rgba(8,11,18,0) 18%)',
            ].join(', ')
          }}
        />

        {/* Mobile: full dark overlay for text readability */}
        <div className="absolute inset-0 bg-[rgba(8,11,18,0.72)] md:hidden" />

        {/* Desktop: right-side gradient scrim — behind card area only */}
        <div
          className="absolute right-0 top-0 h-full w-[55%] hidden md:block pointer-events-none z-[2]"
          style={{ background: 'linear-gradient(to left, rgba(5,8,18,0.88) 0%, rgba(5,8,18,0.65) 50%, transparent 100%)' }}
        />

        {/* Card wrapper: centered on mobile, floated right on desktop */}
        <div className="relative z-10 w-full max-w-md md:absolute md:right-[3%] md:top-1/2 md:-translate-y-1/2 md:w-[40%] md:max-w-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 14 }}
            className="w-full glass-panel p-5 sm:p-7 rounded-2xl shadow-2xl"
          >
        <div className="flex flex-col items-center mb-5">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="p-2.5 bg-gold/10 rounded-full text-gold mb-2.5 border border-gold/20"
          >
            <Dumbbell className="h-6 w-6 sm:h-7 sm:w-7" />
          </motion.div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-snow tracking-tight">
            Welcome to <span className="text-gold">MaxxFit</span>
          </h2>
          <p className="text-snow-dim mt-1 text-xs sm:text-sm">
            Train Smarter. Eat Better. Achieve More.
          </p>
        </div>

        <AnimatePresence>
          {error === 'EMAIL_NOT_VERIFIED' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-amber-950/50 border border-amber-500/30 text-amber-200 p-3 rounded-lg text-xs mb-4"
            >
              <div className="flex items-start gap-2 mb-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>Please verify your email before logging in.</span>
              </div>
              {resendStatus === 'sent' ? (
                <div className="flex items-center gap-2 text-green-400 text-xs font-medium">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Verification email resent — check your inbox!
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendStatus === 'sending'}
                  className="flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-100 font-semibold underline transition-colors disabled:opacity-60"
                >
                  {resendStatus === 'sending' ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                  Resend verification email
                </button>
              )}
            </motion.div>
          )}
          {error && error !== 'EMAIL_NOT_VERIFIED' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 bg-red-950/50 border border-red-500/30 text-red-200 p-2.5 rounded-lg text-xs mb-4"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>


        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Mail className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                onBlur={handleEmailBlur}
                className={`w-full glass-input pl-9 sm:pl-10 pr-4 py-2.5 rounded-lg text-snow text-sm focus:outline-none ${emailError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="you@example.com"
              />
            </div>
            <AnimatePresence>
              {emailError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-gold hover:text-gold-hover font-semibold transition-colors"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Lock className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                onBlur={handlePasswordBlur}
                className={`w-full glass-input pl-9 sm:pl-10 pr-10 py-2.5 rounded-lg text-snow text-sm focus:outline-none ${passwordError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <Eye className="h-4 w-4 sm:h-5 sm:w-5" /> : <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
            </div>
            <AnimatePresence>
              {passwordError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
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
            className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-2.5 sm:py-3 px-4 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent"></div>
            ) : (
              'Sign In'
            )}
          </motion.button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 mt-4 mb-3">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[10px] uppercase tracking-widest text-snow-dim">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Google Sign-In */}
        <div ref={googleBtnContainerRef} className="w-full flex justify-center mb-1 overflow-hidden">
          <GoogleLogin
            key={googleBtnWidth}
            onSuccess={(res) => handleGoogleSuccess(res.credential)}
            onError={() => setError('Google sign-in failed. Please try again.')}
            theme="filled_black"
            size="large"
            text="continue_with"
            shape="rectangular"
            width={String(googleBtnWidth)}
          />
        </div>

        <div className="mt-4 text-center text-xs sm:text-sm text-snow-dim flex flex-col items-center gap-0.5">
          <span>Don't have an account?</span>
          <Link
            to="/signup"
            className="font-semibold text-gold hover:text-gold-hover underline transition-colors whitespace-nowrap"
          >
            Create an Account
          </Link>
        </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Login;
