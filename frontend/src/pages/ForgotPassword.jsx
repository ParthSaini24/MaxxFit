import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Dumbbell, AlertCircle, CheckCircle2, ArrowLeft, RefreshCw, Loader2, KeyRound } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import * as authService from '../services/authService';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isGoogleOnly, setIsGoogleOnly] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);

  // 60-second cooldown state
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleEmailBlur = () => {
    if (!email) {
      setEmailError('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsGoogleOnly(false);
    setIsNotFound(false);

    if (!email) {
      setEmailError('Email is required');
      return;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSubmitted(true);
      setCooldown(60); // Start 60-second cooldown on first send
    } catch (err) {
      if (err.response?.data?.isGoogleOnly) {
        setIsGoogleOnly(true);
        setError(err.response.data.error);
      } else if (err.response?.data?.notFound) {
        setIsNotFound(true);
        setError(err.response.data.error);
      } else {
        setError(err.response?.data?.error || 'Failed to send password reset email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError('');
    setResending(true);
    try {
      await authService.forgotPassword(email);
      setCooldown(60);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resend reset email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080b12] flex items-center justify-center">
      {/* Background Frame */}
      <div className="relative overflow-hidden w-full min-h-screen flex items-center justify-center px-4 py-12 md:w-[92vw] md:min-h-0 md:h-[92vh] md:rounded-2xl md:p-0">
        {/* Background Image */}
        <img
          src={loginBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-40 md:opacity-100"
          style={{ objectPosition: '30% center' }}
        />

        {/* All-edges vignette */}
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

        {/* Mobile dark overlay */}
        <div className="absolute inset-0 bg-[rgba(8,11,18,0.72)] md:hidden" />

        {/* Scrim */}
        <div
          className="absolute right-0 top-0 h-full w-[55%] hidden md:block pointer-events-none z-[2]"
          style={{ background: 'linear-gradient(to left, rgba(5,8,18,0.88) 0%, rgba(5,8,18,0.65) 50%, transparent 100%)' }}
        />

        {/* Card wrapper */}
        <div className="relative z-10 w-full max-w-md md:absolute md:right-[3%] md:top-1/2 md:-translate-y-1/2 md:w-[40%] md:max-w-none md:max-h-[88%] md:overflow-y-auto md:rounded-2xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 14 }}
            className="w-full glass-panel p-8 rounded-2xl shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-col items-center mb-8 text-center">
              <div className="p-3.5 bg-gold/10 rounded-full text-gold mb-3 border border-gold/20 shadow-lg shadow-gold/5">
                <KeyRound className="h-8 w-8" />
              </div>
              <h2 className="text-3xl font-extrabold text-snow tracking-tight">
                Forgot <span className="text-gold">Password?</span>
              </h2>
              <p className="text-snow-dim mt-2 text-sm max-w-xs">
                No worries! Enter your registered email address and we'll send you a password reset link.
              </p>
            </div>

            {/* General Error / Google Only / Not Found Banner */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`flex items-start gap-3 p-4 rounded-xl text-xs font-medium mb-6 ${
                    isGoogleOnly
                      ? 'bg-amber-950/60 border border-amber-500/30 text-amber-200'
                      : 'bg-red-950/60 border border-red-500/30 text-red-200'
                  }`}
                >
                  <AlertCircle className={`h-5 w-5 shrink-0 mt-0.5 ${isGoogleOnly ? 'text-amber-400' : 'text-red-400'}`} />
                  <div className="space-y-1">
                    <p className="leading-relaxed">{error}</p>
                    {isNotFound && (
                      <p className="pt-1">
                        <Link to="/signup" className="text-gold font-bold underline hover:text-gold-hover transition-colors">
                          Create a new account →
                        </Link>
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!submitted ? (
              /* Email Input Form */
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-snow-dim pointer-events-none">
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
                      disabled={loading}
                      className={`w-full glass-input pl-10 pr-4 py-3 rounded-xl text-snow text-sm focus:outline-none ${
                        emailError ? 'border-red-500/50 focus:border-red-500' : ''
                      }`}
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

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3.5 px-4 rounded-xl transition-colors flex justify-center items-center gap-2 text-sm tracking-wide shadow-lg shadow-gold/10 disabled:opacity-60"
                >
                  {loading ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                  ) : (
                    'Send Reset Link'
                  )}
                </motion.button>
              </form>
            ) : (
              /* Success Confirmation View */
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center"
              >
                <div className="bg-gold/10 border border-gold/25 p-5 rounded-2xl space-y-3">
                  <div className="inline-flex p-3 rounded-full bg-gold/15 text-gold">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-bold text-snow">Check Your Inbox</h3>
                  <p className="text-xs text-snow-dim leading-relaxed">
                    If an account exists for <span className="text-gold font-semibold">{email}</span>, you will receive an email with instructions to reset your password shortly.
                  </p>
                  <p className="text-[11px] text-amber-300/80 font-medium pt-1">
                    ⏰ The reset link is valid for <strong>15 minutes</strong>.
                  </p>
                </div>

                {/* Resend Section */}
                <div className="pt-2 space-y-2">
                  <p className="text-xs text-snow-dim">Didn't receive the email?</p>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || resending}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-light/60 text-gold text-xs font-bold border border-gold/15 hover:border-gold/30 hover:bg-navy-light transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {resending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    {cooldown > 0 ? `Resend link in ${cooldown}s` : 'Resend Reset Link'}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Back to Login Link */}
            <div className="mt-8 pt-4 border-t border-gold/10 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs text-snow-dim hover:text-gold font-semibold transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
