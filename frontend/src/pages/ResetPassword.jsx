import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff, CheckCircle2, XCircle, AlertCircle, ArrowLeft, ShieldCheck, KeyRound, Loader2 } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import * as authService from '../services/authService';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [verifyingToken, setVerifyingToken] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  const navigate = useNavigate();

  // Verify token on mount
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setVerifyingToken(false);
        setIsTokenValid(false);
        setTokenError('Password reset token is missing.');
        return;
      }

      try {
        await authService.verifyResetToken(token);
        setIsTokenValid(true);
      } catch (err) {
        setIsTokenValid(false);
        setTokenError(err.response?.data?.error || 'Password reset link is invalid or has expired.');
      } finally {
        setVerifyingToken(false);
      }
    };

    verifyToken();
  }, [token]);

  // Handle automatic redirect after success
  useEffect(() => {
    let timer;
    if (success && redirectCountdown > 0) {
      timer = setInterval(() => {
        setRedirectCountdown((prev) => prev - 1);
      }, 1000);
    } else if (success && redirectCountdown === 0) {
      navigate('/login');
    }
    return () => clearInterval(timer);
  }, [success, redirectCountdown, navigate]);

  // Requirement Checklist Validation
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const isFormValid = hasMinLength && hasUppercase && hasLowercase && hasNumber && passwordsMatch;

  // Calculate strength percentage (0-100%)
  const calculateStrength = () => {
    let score = 0;
    if (hasMinLength) score += 25;
    if (hasUppercase) score += 25;
    if (hasLowercase) score += 25;
    if (hasNumber) score += 25;
    return score;
  };

  const strengthScore = calculateStrength();

  const getStrengthLabel = () => {
    if (strengthScore <= 25) return { label: 'Weak', color: 'bg-red-500', text: 'text-red-400' };
    if (strengthScore <= 50) return { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-400' };
    if (strengthScore <= 75) return { label: 'Good', color: 'bg-blue-500', text: 'text-blue-400' };
    return { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-400' };
  };

  const strengthMeta = getStrengthLabel();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid || loading) return;

    setError('');
    setLoading(true);

    try {
      await authService.resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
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
        <div className="relative z-10 w-full max-w-md md:absolute md:right-[3%] md:top-1/2 md:-translate-y-1/2 md:w-[42%] md:max-w-none md:max-h-[92%] md:overflow-y-auto md:rounded-2xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 14 }}
            className="w-full glass-panel p-8 rounded-2xl shadow-2xl space-y-6"
          >
            {/* Header */}
            <div className="flex flex-col items-center text-center">
              <div className="p-3.5 bg-gold/10 rounded-full text-gold mb-3 border border-gold/20 shadow-lg shadow-gold/5">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <h2 className="text-3xl font-extrabold text-snow tracking-tight">
                Reset <span className="text-gold">Password</span>
              </h2>
              <p className="text-snow-dim mt-1.5 text-xs max-w-xs">
                Create a strong, secure password for your MaxxFit account.
              </p>
            </div>

            {/* Token Verifying Loader State */}
            {verifyingToken && (
              <div className="py-12 flex flex-col items-center justify-center space-y-3 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-gold" />
                <p className="text-xs text-snow-dim font-medium">Verifying reset link security...</p>
              </div>
            )}

            {/* Invalid or Expired Token View */}
            {!verifyingToken && !isTokenValid && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-2"
              >
                <div className="bg-red-950/50 border border-red-500/30 p-5 rounded-2xl space-y-3">
                  <div className="inline-flex p-3 rounded-full bg-red-500/15 text-red-400">
                    <XCircle className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-bold text-snow">Invalid or Expired Link</h3>
                  <p className="text-xs text-red-200/90 leading-relaxed">
                    {tokenError || 'This password reset link is invalid or has expired. Links expire after 15 minutes or after being used.'}
                  </p>
                </div>

                <Link
                  to="/forgot-password"
                  className="w-full inline-flex justify-center items-center gap-2 bg-gold hover:bg-gold-hover text-navy font-bold py-3 px-4 rounded-xl transition-all text-xs tracking-wide shadow-lg shadow-gold/10"
                >
                  <KeyRound className="h-4 w-4" />
                  Request New Reset Link
                </Link>
              </motion.div>
            )}

            {/* Success State */}
            {!verifyingToken && isTokenValid && success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-2"
              >
                <div className="bg-green-950/50 border border-green-500/30 p-6 rounded-2xl space-y-3">
                  <div className="inline-flex p-3.5 rounded-full bg-green-500/15 text-green-400">
                    <CheckCircle2 className="h-10 w-10" />
                  </div>
                  <h3 className="text-xl font-bold text-snow">Password Reset Successful!</h3>
                  <p className="text-xs text-green-200/90 leading-relaxed">
                    Your password has been updated securely. You can now log in using your new credentials.
                  </p>
                  <div className="pt-2 text-xs font-semibold text-gold flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Redirecting to Sign In in {redirectCountdown}s...</span>
                  </div>
                </div>

                <Link
                  to="/login"
                  className="w-full inline-flex justify-center items-center gap-2 bg-gold hover:bg-gold-hover text-navy font-bold py-3.5 px-4 rounded-xl transition-colors text-sm tracking-wide shadow-lg shadow-gold/10"
                >
                  Go to Sign In Now
                </Link>
              </motion.div>
            )}

            {/* Active Password Reset Form */}
            {!verifyingToken && isTokenValid && !success && (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* General Error Banner */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 bg-red-950/60 border border-red-500/30 text-red-200 p-3 rounded-xl text-xs"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* New Password Input */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-snow-dim pointer-events-none">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full glass-input pl-10 pr-10 py-2.5 rounded-xl text-snow text-xs focus:outline-none"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow cursor-pointer"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password Input */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-snow-dim mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-snow-dim pointer-events-none">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full glass-input pl-10 pr-10 py-2.5 rounded-xl text-snow text-xs focus:outline-none"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-snow-dim hover:text-snow cursor-pointer"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Strength Meter & Live Checklist */}
                {password.length > 0 && (
                  <div className="space-y-3 bg-navy-light/40 p-3.5 rounded-xl border border-gold/10">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-snow-dim font-medium">Strength:</span>
                      <span className={`font-bold ${strengthMeta.text}`}>{strengthMeta.label}</span>
                    </div>
                    <div className="h-1.5 w-full bg-navy rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${strengthMeta.color}`}
                        style={{ width: `${strengthScore}%` }}
                      />
                    </div>

                    {/* Requirements Checklist */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                      <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-green-400' : 'text-snow-dim'}`}>
                        {hasMinLength ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <div className="h-3.5 w-3.5 rounded-full border border-snow-dim/40 shrink-0" />}
                        <span>At least 8 chars</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${hasUppercase ? 'text-green-400' : 'text-snow-dim'}`}>
                        {hasUppercase ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <div className="h-3.5 w-3.5 rounded-full border border-snow-dim/40 shrink-0" />}
                        <span>1 uppercase letter</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${hasLowercase ? 'text-green-400' : 'text-snow-dim'}`}>
                        {hasLowercase ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <div className="h-3.5 w-3.5 rounded-full border border-snow-dim/40 shrink-0" />}
                        <span>1 lowercase letter</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-green-400' : 'text-snow-dim'}`}>
                        {hasNumber ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <div className="h-3.5 w-3.5 rounded-full border border-snow-dim/40 shrink-0" />}
                        <span>1 number</span>
                      </div>
                      <div className={`flex items-center gap-1.5 col-span-1 sm:col-span-2 ${passwordsMatch ? 'text-green-400' : 'text-snow-dim'}`}>
                        {passwordsMatch ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <div className="h-3.5 w-3.5 rounded-full border border-snow-dim/40 shrink-0" />}
                        <span>Passwords match</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <motion.button
                  whileHover={isFormValid ? { scale: 1.02 } : {}}
                  whileTap={isFormValid ? { scale: 0.98 } : {}}
                  type="submit"
                  disabled={!isFormValid || loading}
                  className="w-full bg-gold hover:bg-gold-hover text-navy font-bold py-3 px-4 rounded-xl transition-all flex justify-center items-center gap-2 text-xs tracking-wide shadow-lg shadow-gold/10 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                  ) : (
                    'Reset Password'
                  )}
                </motion.button>

                {/* Back to Login Link */}
                <div className="pt-2 text-center">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 text-xs text-snow-dim hover:text-gold font-semibold transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Sign In
                  </Link>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
