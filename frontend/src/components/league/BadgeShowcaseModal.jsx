import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Star, Sparkles, X, ChevronRight } from 'lucide-react';
import LeagueBadge from './LeagueBadge';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

const TIER_SUBTITLES = {
  rookie: 'Beginner Fitness Path',
  lifter: 'Consistent Strength & Focus',
  athlete: 'Endurance & Athletic Discipline',
  warrior: 'Unstoppable Momentum',
  beast: 'Elite Athletic Power',
  titan: 'Legendary Monument of Strength',
  alpha: 'Apex Tier Fitness Master',
  elite: 'World-Class Athletic Pinnacle',
  legend: 'Immortal Fitness Pioneer',
  maxxfit_legend: 'Ultimate Infinite MaxxFit Legend'
};

export const BadgeShowcaseModal = ({
  isOpen = false,
  onClose,
  onComplete,
  league,
  currentXP = 0,
  stars = 0,
  enableSound = true
}) => {
  useBodyScrollLock(isOpen);
  const canvasRef = useRef(null);
  const [stage, setStage] = useState(0); // 0: Init, 1: Lift, 2: 3D Spin, 3: Sunburst, 4: Particles, 5: Showcase, 6: Transition
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  let tierKey = 'rookie';
  let leagueName = 'Rookie I';

  if (typeof league === 'object' && league !== null) {
    tierKey = (league.tier || 'rookie').toLowerCase();
    if (league.id === 'maxxfit_legend') tierKey = 'maxxfit_legend';
    leagueName = league.name || 'Rookie I';
  } else if (typeof league === 'string') {
    leagueName = league;
    const lower = league.toLowerCase();
    if (lower.includes('maxxfit')) tierKey = 'maxxfit_legend';
    else if (lower.includes('legend')) tierKey = 'legend';
    else if (lower.includes('elite')) tierKey = 'elite';
    else if (lower.includes('alpha')) tierKey = 'alpha';
    else if (lower.includes('titan')) tierKey = 'titan';
    else if (lower.includes('beast')) tierKey = 'beast';
    else if (lower.includes('warrior')) tierKey = 'warrior';
    else if (lower.includes('athlete')) tierKey = 'athlete';
    else if (lower.includes('lifter')) tierKey = 'lifter';
    else tierKey = 'rookie';
  }

  const subtitle = TIER_SUBTITLES[tierKey] || 'MaxxFit League Champion';

  // Check prefers-reduced-motion
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);
    }
  }, []);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setStage(0);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Audio effect generator using Web Audio API
  const playAudioChime = () => {
    if (!enableSound || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Whoosh sound
      const bufferSize = ctx.sampleRate * 0.35;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(3000, ctx.currentTime + 0.3);

      const gainNoise = ctx.createGain();
      gainNoise.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNoise.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      whiteNoise.connect(filter);
      filter.connect(gainNoise);
      gainNoise.connect(ctx.destination);
      whiteNoise.start();

      // Golden Chime notes
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + 0.1 + idx * 0.08);

        gain.gain.setValueAtTime(0.001, ctx.currentTime + 0.1 + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.12 + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7 + idx * 0.08);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + 0.1 + idx * 0.08);
        osc.stop(ctx.currentTime + 0.8 + idx * 0.08);
      });
    } catch (e) {
      // Audio blocked or unsupported
    }
  };

  // Main stage progression timer
  useEffect(() => {
    if (!isOpen) return;

    if (reducedMotion) {
      const t = setTimeout(() => {
        if (onComplete) onComplete();
      }, 300);
      return () => clearTimeout(t);
    }

    playAudioChime();
    setStage(1);

    const t1 = setTimeout(() => setStage(2), 300);
    const t2 = setTimeout(() => setStage(3), 800);
    const t3 = setTimeout(() => setStage(4), 1800);
    const t4 = setTimeout(() => setStage(5), 3300);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [isOpen, reducedMotion]);

  // Canvas Sunburst Rays & Golden Sparkle Particles Animation
  useEffect(() => {
    if (!isOpen || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);

    const particleCount = 50;
    const particles = Array.from({ length: particleCount }, () => ({
      x: width / 2 + (Math.random() - 0.5) * 160,
      y: height / 2 + (Math.random() - 0.5) * 160,
      vx: (Math.random() - 0.5) * 2.5,
      vy: (Math.random() - 0.5) * 2.5 - 0.8,
      size: Math.random() * 3.5 + 1.5,
      alpha: Math.random(),
      maxAlpha: Math.random() * 0.85 + 0.15,
      life: Math.random() * 100,
      maxLife: 80 + Math.random() * 60
    }));

    let rotationAngle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const isLightMode = typeof document !== 'undefined' && (document.documentElement.getAttribute('data-theme') === 'light' || !document.documentElement.classList.contains('dark'));

      rotationAngle += 0.004;

      // 1. Rotating Sunburst Light Beams
      const numRays = 18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotationAngle);

      for (let i = 0; i < numRays; i++) {
        const angle = (i * Math.PI * 2) / numRays;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, Math.max(width, height) * 0.95, angle - 0.1, angle + 0.1);
        ctx.closePath();

        const grad = ctx.createRadialGradient(0, 0, 40, 0, 0, Math.max(width, height) * 0.95);
        if (isLightMode) {
          grad.addColorStop(0, 'rgba(217, 119, 6, 0.22)');
          grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.1)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, 'rgba(255, 215, 0, 0.25)');
          grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.09)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();

      // 2. Center Radial Bloom
      const bloomGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 280);
      if (isLightMode) {
        bloomGrad.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
        bloomGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.18)');
        bloomGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        bloomGrad.addColorStop(0, 'rgba(255, 215, 0, 0.38)');
        bloomGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.16)');
        bloomGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = bloomGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 280, 0, Math.PI * 2);
      ctx.fill();

      // 3. Floating Gold Particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        if (p.life > p.maxLife) {
          p.x = cx + (Math.random() - 0.5) * 160;
          p.y = cy + (Math.random() - 0.5) * 160;
          p.life = 0;
          p.alpha = 0;
        }

        const halfLife = p.maxLife / 2;
        p.alpha = p.life < halfLife
          ? (p.life / halfLife) * p.maxAlpha
          : (1 - (p.life - halfLife) / halfLife) * p.maxAlpha;

        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 223, 0, ${Math.max(0, p.alpha)})`;
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, reducedMotion]);

  if (!isOpen || !mounted) return null;

  const handleDismiss = () => {
    setStage(6);
    setTimeout(() => {
      if (onClose) onClose();
    }, 250);
  };

  const handleOpenDetails = (e) => {
    if (e) e.stopPropagation();
    setStage(6);
    setTimeout(() => {
      if (onComplete) onComplete();
      if (onClose) onClose();
    }, 250);
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={handleDismiss}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-between p-6 bg-slate-100/95 dark:bg-slate-950/95 backdrop-blur-2xl overflow-hidden select-none cursor-pointer"
        >
          {/* Background Sunburst & Particle Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 pointer-events-none z-0"
          />

          {/* Lens Flare Radial Flash */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: stage >= 3 ? [0, 0.85, 0.3] : 0, scale: stage >= 3 ? [0.8, 1.4, 1.2] : 0.8 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute w-[650px] h-[650px] rounded-full bg-radial from-amber-500/30 via-yellow-400/15 dark:from-amber-400/40 dark:via-yellow-500/15 to-transparent blur-3xl pointer-events-none z-0"
          />

          {/* Top Subtle Close Hint */}
          <div className="relative z-10 pt-4 text-center">
            <span className="text-[11px] uppercase tracking-widest font-extrabold text-amber-800 dark:text-amber-400 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 rounded-full border border-amber-500/40 backdrop-blur-md shadow-md">
              Click anywhere to close
            </span>
          </div>

          {/* Center Showcase Content Box */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center max-w-lg w-full my-auto space-y-4">
            
            {/* Prominent 3D Rotating Badge Container */}
            <div className="relative flex items-center justify-center my-2 py-4 z-20">
              {/* Backlight Glow */}
              <div className="absolute w-56 h-56 bg-amber-500/25 dark:bg-amber-500/30 rounded-full blur-3xl pointer-events-none z-0" />

              <motion.div
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{
                  scale: stage === 0 ? 0.5 : stage === 1 ? 1.1 : stage >= 5 ? 1.25 : 1.35,
                  opacity: stage === 0 ? 0 : 1,
                  rotateY: stage >= 2 ? [0, 1080] : 0,
                  rotateX: stage >= 2 ? [6, -2, 0] : 0,
                  y: stage >= 5 ? [-6, 6, -6] : 0
                }}
                transition={{
                  rotateY: { duration: 3.2, ease: [0.25, 1, 0.4, 1] },
                  rotateX: { duration: 3.2, ease: [0.25, 1, 0.4, 1] },
                  y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                  scale: { type: 'spring', stiffness: 140, damping: 22 },
                  opacity: { duration: 0.4 }
                }}
                className="relative z-10 cursor-pointer"
              >
                {/* Shine Sweep Overlay Effect */}
                <motion.div
                  initial={{ x: '-100%', opacity: 0 }}
                  animate={{ x: stage >= 3 ? ['-100%', '200%'] : '-100%', opacity: stage >= 3 ? [0, 0.9, 0] : 0 }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent transform -skew-x-12 pointer-events-none z-30"
                />

                <LeagueBadge
                  league={league}
                  xp={currentXP}
                  stars={stars}
                  size="xl"
                  animate={false}
                  showStars={true}
                />
              </motion.div>
            </div>

            {/* Reveal Text Elements (Stage 5 Showcase) */}
            <AnimatePresence>
              {stage >= 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                  className="space-y-3 z-10"
                >
                  {/* Category Pill */}
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-400 text-xs font-black uppercase tracking-widest shadow-md">
                    <Sparkles size={13} className="text-amber-600 dark:text-amber-400 animate-spin-slow" />
                    Official League Rank
                  </div>

                  {/* Main Title */}
                  <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-amber-600 to-yellow-600 dark:from-amber-200 dark:via-yellow-400 dark:to-amber-500 tracking-tight drop-shadow-sm">
                    {leagueName}
                  </h1>

                  {/* Subtitle */}
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200 max-w-sm mx-auto leading-snug">
                    {subtitle}
                  </p>

                  {/* XP & Stars Pills */}
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <span className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-1.5 shadow-md">
                      <Trophy size={14} className="text-amber-600 dark:text-amber-400" />
                      {currentXP.toLocaleString()} XP
                    </span>

                    {stars > 0 && (
                      <span className="px-3.5 py-1.5 rounded-xl bg-yellow-500/20 dark:bg-yellow-500/15 border border-yellow-500/40 text-amber-800 dark:text-yellow-300 text-xs font-bold flex items-center gap-1 shadow-md">
                        <Star size={13} className="fill-yellow-500 text-amber-600 dark:fill-yellow-400 dark:text-yellow-400" />
                        {stars} Stars
                      </span>
                    )}
                  </div>

                  {/* Action Button */}
                  <div className="pt-3">
                    <button
                      onClick={handleOpenDetails}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-black text-sm tracking-wide shadow-xl shadow-amber-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    >
                      <span>View League Details & Roadmap</span>
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Tap Anywhere Hint */}
          <div className="relative z-10 pb-4 text-center">
            <span className="text-xs text-amber-800 dark:text-amber-400 font-bold tracking-wide animate-pulse">
              Click anywhere on screen to return to dashboard
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default BadgeShowcaseModal;
