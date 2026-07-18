import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Dumbbell, AlertCircle, ArrowRight, Eye, EyeOff, CheckCircle, RefreshCw, Loader2 } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import { GoogleLogin } from '@react-oauth/google';
import * as authService from '../services/authService';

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

  const getPasswordState = (pwd) => {
    return {
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      special: /[\W_]/.test(pwd),
    };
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

  const getMissingPasswordRequirements = (pwd) => {
    const state = getPasswordState(pwd);
    const missing = [];
    if (!state.length) missing.push('at least 8 characters');
    if (!state.uppercase) missing.push('one uppercase letter');
    if (!state.lowercase) missing.push('one lowercase letter');
    if (!state.number) missing.push('one number');
    return missing;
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
      await register(email, password);
      setRegisteredEmail(email);
      setRegistered(true);
    } catch (err) {
      setError(err || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendStatus('sending');
    try {
      await authService.resendVerification(registeredEmail);
      setResendStatus('sent');
    } catch {
      setResendStatus('idle');
    }
  };

  const pwdState = getPasswordState(password);
  const strength = getPasswordStrength(password);

  return (
    <>
    {/* ── Registered: "Check your inbox" state ──────────────────────── */}
    {registered && (
      <div className="min-h-screen bg-[#080b12] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md mx-4 glass-card rounded-2xl p-10 text-center"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
            className="inline-flex p-4 bg-gold/10 rounded-full border border-gold/20 text-gold mb-6"
          >
            <Mail className="h-12 w-12" />
          </motion.div>
          <h1 className="text-2xl font-extrabold text-snow mb-3">Verify your email</h1>
          <p className="text-snow-dim text-sm leading-relaxed mb-2">
            We've sent a verification link to
          </p>
          <p className="text-gold font-semibold text-sm mb-6">{registeredEmail}</p>
          <p className="text-snow-dim text-sm leading-relaxed mb-8">
            Click the link in the email to activate your account. The link expires in 24 hours.
          </p>
          <div className="h-px bg-white/10 mb-6" />
          <AnimatePresence mode="wait">
            {resendStatus === 'sent' ? (
              <motion.div
                key="sent"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center gap-2 text-green-400 text-sm font-medium"
              >
                <CheckCircle className="h-5 w-5" />
                Verification email resent!
              </motion.div>
            ) : (
              <motion.button
                key="resend"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleResendEmail}
                disabled={resendStatus === 'sending'}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border border-white/10 text-snow-dim hover:text-snow hover:border-white/20 text-sm transition-colors disabled:opacity-60"
              >
                {resendStatus === 'sending'
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <RefreshCw className="h-4 w-4" />}
                Resend verification email
              </motion.button>
            )}
          </AnimatePresence>
          <p className="text-snow-dim text-xs mt-6">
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
    <div className="min-h-screen bg-[#080b12] flex items-center justify-center">
      {/* Responsive image frame — inset on desktop, full-bleed dimmed on mobile */}
      <div className="relative overflow-hidden w-full min-h-screen flex items-center justify-center px-4 py-12 md:w-[92vw] md:min-h-0 md:h-[92vh] md:rounded-2xl md:p-0">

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
        <div className="relative z-10 w-full max-w-md md:absolute md:right-[3%] md:top-1/2 md:-translate-y-1/2 md:w-[40%] md:max-w-none md:max-h-[88%] md:overflow-y-auto md:rounded-2xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 14 }}
            className="w-full glass-panel p-8 rounded-2xl shadow-2xl"
          >
        <div className="flex flex-col items-center mb-8">
          <motion.div
            animate={{ scale: [1, 1.05, 0.95, 1] }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="p-3 bg-gold/10 rounded-full text-gold mb-3 border border-gold/20"
          >
            <Dumbbell className="h-8 w-8" />
          </motion.div>
          <h2 className="text-3xl font-extrabold text-snow tracking-tight">
            Join <span className="text-gold">MaxxFit</span>
          </h2>
          <p className="text-snow-dim mt-2 text-sm">
            Begin your journey to a stronger, healthier version of you.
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


        <form onSubmit={handleSubmit} className="space-y-5">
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
                placeholder="•••••••• (Min 8 chars)"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>

            {/* Password strength indicator and criteria list */}
            {password && (
              <div className="mt-2.5 space-y-2">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-snow-dim">Password Strength</span>
                  <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 h-1.5">
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 1 ? strength.color : 'bg-navy-light/40'}`} />
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 3 ? strength.color : 'bg-navy-light/40'}`} />
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.score >= 5 ? strength.color : 'bg-navy-light/40'}`} />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.length ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.length ? 'text-snow/80' : 'text-snow-dim/60'}>At least 8 chars</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.uppercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.uppercase ? 'text-snow/80' : 'text-snow-dim/60'}>One uppercase</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-snow-dim">
                    <div className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${pwdState.lowercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500/20' : 'bg-snow-dim/30'}`} />
                    <span className={pwdState.lowercase ? 'text-snow/80' : 'text-snow-dim/60'}>One lowercase</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-snow-dim">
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
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-snow-dim pointer-events-none">
                <Lock className="h-5 w-5" />
              </span>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPasswordError) setConfirmPasswordError('');
                }}
                onBlur={handleConfirmPasswordBlur}
                className={`w-full glass-input pl-10 pr-10 py-3 rounded-lg text-snow text-sm focus:outline-none ${confirmPasswordError ? 'border-red-500/50 focus:border-red-500' : ''}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow focus:outline-none cursor-pointer"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>
            <AnimatePresence>
              {confirmPasswordError && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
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
            className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 px-4 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10"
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
        <div className="flex items-center gap-3 mt-6 mb-4">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[11px] uppercase tracking-widest text-snow-dim">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Google Sign-In */}
        <div className="flex justify-center mb-2">
          <GoogleLogin
            onSuccess={(res) => handleGoogleSuccess(res.credential)}
            onError={() => setError('Google sign-in failed. Please try again.')}
            theme="filled_black"
            size="large"
            text="continue_with"
            shape="rectangular"
            width="340"
          />
        </div>

        <p className="mt-6 text-center text-sm text-snow-dim">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-gold hover:text-gold-hover underline transition-colors">
            Sign In
          </Link>
        </p>
          </motion.div>
        </div>
      </div>
    </div>
    )}
    </>
  );
};

export default Signup;
