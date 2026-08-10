import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Dumbbell, AlertCircle, ArrowRight, Eye, EyeOff, CheckCircle, RefreshCw, Loader2 } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import { GoogleLogin } from '@react-oauth/google';
import * as authService from '../services/authService';
import { getPasswordState, getMissingPasswordRequirements } from '../utils/validation';

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [resendStatus, setResendStatus] = useState('idle');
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

  const { register, loginWithGoogle } = useAuth();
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

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', score: 0, color: 'bg-transparent', textColor: 'text-snow-dim' };
    const state = getPasswordState(pwd);
    let score = 0;
    if (state.length) score++;
    if (state.uppercase) score++;
    if (state.lowercase) score++;
    if (state.number) score++;
    if (state.special) score++;

    if (score <= 2) {
      return { label: 'Weak', score, color: 'bg-red-500', textColor: 'text-red-400' };
    } else if (score <= 4) {
      return { label: 'Medium', score, color: 'bg-amber-500', textColor: 'text-amber-400' };
    } else {
      return { label: 'Strong', score, color: 'bg-emerald-500', textColor: 'text-emerald-400' };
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
      return;
    }
    const missing = getMissingPasswordRequirements(password);
    if (missing.length > 0) {
      setPasswordError(`Password requires: ${missing.join(', ')}`);
    } else {
      setPasswordError('');
    }
  };

  const handleConfirmPasswordBlur = () => {
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password');
    } else if (confirmPassword !== password) {
      setConfirmPasswordError('Passwords do not match');
    } else {
      setConfirmPasswordError('');
    }
  };

  const [emailDeliveryWarning, setEmailDeliveryWarning] = useState(false);
  const [resendError, setResendError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    let hasError = false;

    // Validate email
    if (!email) {
      setEmailError('Email is required');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
      hasError = true;
    } else {
      setEmailError('');
    }

    // Validate password
    if (!password) {
      setPasswordError('Password is required');
      hasError = true;
    } else {
      const missing = getMissingPasswordRequirements(password);
      if (missing.length > 0) {
        setPasswordError(`Password requires: ${missing.join(', ')}`);
        hasError = true;
      } else {
        setPasswordError('');
      }
    }

    // Validate confirm password
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password');
      hasError = true;
    } else if (confirmPassword !== password) {
      setConfirmPasswordError('Passwords do not match');
      hasError = true;
    } else {
      setConfirmPasswordError('');
    }

    if (hasError) return;

    setLoading(true);
    try {
      const res = await register(email, password);
      setRegisteredEmail(email);
      if (res && res.emailSent === false) {
        setEmailDeliveryWarning(true);
      } else {
        setEmailDeliveryWarning(false);
      }
      setRegistered(true);
    } catch (err) {
      setError(err || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendStatus('sending');
    setResendError('');
    try {
      await authService.resendVerification(registeredEmail);
      setResendStatus('sent');
      setEmailDeliveryWarning(false);
    } catch (err) {
      setResendStatus('error');
      setResendError(err.response?.data?.error || 'Failed to send verification email. Please try again.');
    }
  };

  const pwdState = getPasswordState(password);
  const strength = getPasswordStrength(password);

  return (
    <>
    {/* ── Registered: "Check your inbox" state ──────────────────────── */}
    {registered && (
      <div className="h-screen w-full bg-[#080b12] flex items-center justify-center overflow-hidden px-4">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md glass-panel rounded-2xl p-8 text-center"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
            className="inline-flex p-3.5 bg-gold/10 rounded-full border border-gold/20 text-gold mb-5"
          >
            <Mail className="h-10 w-10" />
          </motion.div>
          <h1 className="text-2xl font-extrabold text-snow mb-2">Verify your email</h1>
          
          {emailDeliveryWarning ? (
            <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-200 text-xs leading-relaxed text-left flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <span>Account created! However, we had trouble sending the email automatically. Please click <strong>Resend verification email</strong> below to receive your link.</span>
            </div>
          ) : (
            <>
              <p className="text-snow-dim text-xs sm:text-sm leading-relaxed mb-1">
                We've sent a verification link to
              </p>
              <p className="text-gold font-semibold text-sm mb-4">{registeredEmail}</p>
              <p className="text-snow-dim text-xs sm:text-sm leading-relaxed mb-6">
                Click the link in the email to activate your account. The link expires in 24 hours.
              </p>
            </>
          )}

          {resendError && (
            <div className="mb-4 p-2.5 bg-red-500/10 border border-red-500/30 rounded-lg text-red-300 text-xs text-left flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
              <span>{resendError}</span>
            </div>
          )}

          <div className="h-px bg-white/10 mb-5" />
          <AnimatePresence mode="wait">
            {resendStatus === 'sent' ? (
              <motion.div
                key="sent"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center gap-2 text-green-400 text-sm font-medium"
              >
                <CheckCircle className="h-4 w-4" />
                Verification email resent!
              </motion.div>
            ) : (
              <motion.button
                key="resend"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleResendEmail}
                disabled={resendStatus === 'sending'}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-white/10 text-snow-dim hover:text-snow hover:border-white/20 text-xs sm:text-sm transition-colors disabled:opacity-60"
              >
                {resendStatus === 'sending'
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <RefreshCw className="h-3.5 w-3.5" />}
                Resend verification email
              </motion.button>
            )}
          </AnimatePresence>
          <p className="text-snow-dim text-xs mt-5">
            Already verified?{' '}
            <Link to="/login" className="text-gold hover:text-gold-hover font-semibold underline transition-colors">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    )}

    {/* ── Normal signup form ─────────────────────────────────────────── */}
    {!registered && (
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
            className="w-full glass-panel p-5 sm:p-6 lg:p-7 rounded-2xl shadow-2xl"
          >
        <div className="flex flex-col items-center mb-4">
          <motion.div
            animate={{ scale: [1, 1.05, 0.95, 1] }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="p-2.5 bg-gold/10 rounded-full text-gold mb-2 border border-gold/20"
          >
            <Dumbbell className="h-5 w-5 sm:h-6 sm:w-6" />
          </motion.div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-snow tracking-tight">
            Join <span className="text-gold">MaxxFit</span>
          </h2>
          <p className="text-snow-dim mt-0.5 text-xs sm:text-sm">
            Begin your journey to a stronger, healthier version of you.
          </p>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 bg-red-950/50 border border-red-500/30 text-red-200 p-2.5 rounded-lg text-xs mb-3"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>


        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">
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
                className={`w-full glass-input pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded-lg text-snow text-sm focus:outline-none ${emailError ? 'border-red-500/50 focus:border-red-500' : ''}`}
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">
              Password
            </label>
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
                className={`w-full glass-input pl-9 sm:pl-10 pr-10 py-2 sm:py-2.5 rounded-lg text-snow text-sm focus:outline-none ${passwordError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="•••••••• (Min 8 chars)"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <Eye className="h-4 w-4 sm:h-5 sm:w-5" /> : <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
            </div>

            {/* Password strength indicator and criteria list */}
            {password && (
              <div className="mt-1.5 space-y-1">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-snow-dim">Password Strength</span>
                  <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 h-1">
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 1 ? strength.color : 'bg-navy-light/40'}`} />
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 3 ? strength.color : 'bg-navy-light/40'}`} />
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 5 ? strength.color : 'bg-navy-light/40'}`} />
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pt-0.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.length ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.length ? 'text-snow/80' : 'text-snow-dim/60'}>At least 8 chars</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.uppercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.uppercase ? 'text-snow/80' : 'text-snow-dim/60'}>One uppercase</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.lowercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.lowercase ? 'text-snow/80' : 'text-snow-dim/60'}>One lowercase</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.number ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.number ? 'text-snow/80' : 'text-snow-dim/60'}>One number</span>
                  </div>
                </div>
              </div>
            )}

            <AnimatePresence>
              {passwordError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-red-400 font-medium flex items-start gap-1 overflow-hidden"
                >
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>{passwordError}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Lock className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPasswordError) setConfirmPasswordError('');
                }}
                onBlur={handleConfirmPasswordBlur}
                className={`w-full glass-input pl-9 sm:pl-10 pr-10 py-2 sm:py-2.5 rounded-lg text-snow text-sm focus:outline-none ${confirmPasswordError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <Eye className="h-4 w-4 sm:h-5 sm:w-5" /> : <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
            </div>
            <AnimatePresence>
              {confirmPasswordError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-red-400 font-medium flex items-center gap-1 overflow-hidden"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  {confirmPasswordError}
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
              <>
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 mt-3.5 mb-2.5">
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

        <div className="mt-3.5 text-center text-xs sm:text-sm text-snow-dim flex flex-col items-center gap-0.5">
          <span>Already have an account?</span>
          <Link
            to="/login"
            className="font-semibold text-gold hover:text-gold-hover underline transition-colors whitespace-nowrap"
          >
            Sign In
          </Link>
        </div>
          </motion.div>
        </div>
      </div>
    </div>
    )}
    </>
  );
};

export default Signup;
