import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Dumbbell, Mail, Loader2, RefreshCw } from 'lucide-react';
import * as authService from '../services/authService';
import { useAuth } from '../context/AuthContext';
import loginBg from '../assets/login-bg.png';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { reloadUser } = useAuth();

  const [status, setStatus] = useState('idle'); // idle | verifying | success | error | resending | resent
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const hasFired = useRef(false);

  useEffect(() => {
    if (token && !hasFired.current) {
      hasFired.current = true;
      handleVerify();
    }
  }, [token]);

  const handleVerify = async () => {
    setStatus('verifying');
    try {
      const data = await authService.verifyEmail(token);
      if (data.token) {
        // Auto-login: store JWT then redirect
        sessionStorage.setItem('maxxfit_token', data.token);
        if (reloadUser) {
          await reloadUser();
        }
      }
      setStatus('success');
      setTimeout(() => {
        navigate(data.isOnboarded ? '/dashboard' : '/onboard');
      }, 2500);
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.error || 'Verification failed. The link may have expired.');
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setStatus('resending');
    try {
      await authService.resendVerification(email.trim());
      setStatus('resent');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.error || 'Failed to resend. Please try again.');
    }
  };

  // ── No token in URL → "check your inbox" holding page ─────────────────────
  if (!token) {
    return (
      <div className="relative min-h-screen bg-[#080b12] flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 hidden md:flex items-center justify-center pointer-events-none">
          <div className="relative w-[92vw] h-[92vh] rounded-2xl overflow-hidden">
            <img src={loginBg} alt="" className="w-full h-full object-cover object-[30%_center]" />
            <div className="absolute inset-0" style={{background:'linear-gradient(to right,transparent 40%,#080b12 90%)'}} />
            <div className="absolute inset-0" style={{background:'linear-gradient(to bottom,#080b12 0%,transparent 15%,transparent 85%,#080b12 100%)'}} />
          </div>
        </div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 w-full max-w-md mx-4 glass-card rounded-2xl p-10 text-center"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
            className="inline-flex p-4 bg-gold/10 rounded-full border border-gold/20 text-gold mb-6"
          >
            <Mail className="h-10 w-10" />
          </motion.div>

          <h1 className="text-2xl font-extrabold text-snow mb-3">Check your inbox</h1>
          <p className="text-snow-dim text-sm leading-relaxed mb-8">
            We've sent a verification link to your email address.<br />
            Click the link in that email to activate your account.
          </p>

          <div className="h-px bg-white/10 mb-8" />

          <p className="text-snow-dim text-sm mb-4">Didn't receive it? Enter your email to resend:</p>

          <AnimatePresence mode="wait">
            {status === 'resent' ? (
              <motion.div
                key="resent"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center gap-2 text-green-400 text-sm font-medium"
              >
                <CheckCircle className="h-5 w-5" />
                Verification email sent!
              </motion.div>
            ) : (
              <motion.div key="form" className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="flex-1 glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                />
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleResend}
                  disabled={status === 'resending' || !email.trim()}
                  className="px-4 py-3 bg-gold text-navy font-bold rounded-lg text-sm flex items-center gap-1 disabled:opacity-60"
                >
                  {status === 'resending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Resend
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-snow-dim text-xs mt-8">
            Back to{' '}
            <Link to="/login" className="text-gold hover:text-gold-hover font-semibold underline transition-colors">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    );
  }

  // ── Token in URL → verifying / result ──────────────────────────────────────
  return (
    <div className="relative min-h-screen bg-[#080b12] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 hidden md:flex items-center justify-center pointer-events-none">
        <div className="relative w-[92vw] h-[92vh] rounded-2xl overflow-hidden">
          <img src={loginBg} alt="" className="w-full h-full object-cover object-[30%_center]" />
          <div className="absolute inset-0" style={{background:'linear-gradient(to right,transparent 40%,#080b12 90%)'}} />
          <div className="absolute inset-0" style={{background:'linear-gradient(to bottom,#080b12 0%,transparent 15%,transparent 85%,#080b12 100%)'}} />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md mx-4 glass-card rounded-2xl p-10 text-center"
      >
        <AnimatePresence mode="wait">
          {status === 'verifying' && (
            <motion.div key="verifying" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Loader2 className="h-14 w-14 text-gold animate-spin mx-auto mb-6" />
              <h1 className="text-2xl font-extrabold text-snow mb-2">Verifying your email…</h1>
              <p className="text-snow-dim text-sm">Just a moment.</p>
            </motion.div>
          )}

          {status === 'success' && (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                className="inline-flex p-4 bg-green-500/10 rounded-full border border-green-500/30 text-green-400 mb-6"
              >
                <CheckCircle className="h-12 w-12" />
              </motion.div>
              <h1 className="text-2xl font-extrabold text-snow mb-3">Email verified!</h1>
              <p className="text-snow-dim text-sm">Your account is now active. Redirecting you in a moment…</p>
            </motion.div>
          )}

          {status === 'error' && (
            <motion.div key="error" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="inline-flex p-4 bg-red-500/10 rounded-full border border-red-500/30 text-red-400 mb-6">
                <XCircle className="h-12 w-12" />
              </div>
              <h1 className="text-2xl font-extrabold text-snow mb-3">Verification failed</h1>
              <p className="text-snow-dim text-sm mb-8">{message}</p>

              <p className="text-snow-dim text-sm mb-3">Enter your email to get a new link:</p>
              <AnimatePresence mode="wait">
                {status === 'resent' ? (
                  <motion.div
                    key="resent"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center justify-center gap-2 text-green-400 text-sm"
                  >
                    <CheckCircle className="h-5 w-5" />
                    New verification email sent!
                  </motion.div>
                ) : (
                  <motion.div key="form" className="flex gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="flex-1 glass-input px-4 py-3 rounded-lg text-snow text-sm focus:outline-none"
                    />
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handleResend}
                      disabled={status === 'resending' || !email.trim()}
                      className="px-4 py-3 bg-gold text-navy font-bold rounded-lg text-sm flex items-center gap-1 disabled:opacity-60"
                    >
                      {status === 'resending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                      Resend
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="text-snow-dim text-xs mt-6">
                <Link to="/login" className="text-gold hover:text-gold-hover font-semibold underline transition-colors">
                  Back to Sign In
                </Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default VerifyEmail;
