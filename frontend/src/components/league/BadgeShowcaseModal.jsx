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

// Animation & Audio Timeline Sync Constants (Single Source of Truth)
const ANIMATION_TIMELINE = {
  STAGE_1_LIFT: 0,        // 0ms: Lift & scale begins
  STAGE_2_ROTATION: 0.30, // 300ms: 3D rotation begins
  STAGE_3_REVEAL: 0.80,   // 800ms: Badge front-facing lock, ambient glow expand
  STAGE_4_DETAILS: 1.80,  // 1800ms: Rank details fade in
  STAGE_5_IDLE: 3.30,     // 3300ms: Idle floating
  WHOOSH_DURATION: 1.30   // 1300ms: Total whoosh duration, perfectly timed with rotation & reveal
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
  const audioContextRef = useRef(null);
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

  // Safe audio cleanup to prevent overlapping sounds or dangling contexts
  const stopAudio = () => {
    if (audioContextRef.current) {
      try {
        const ctx = audioContextRef.current;
        if (ctx.state !== 'closed') {
          if (ctx.masterGain && ctx.currentTime) {
            ctx.masterGain.gain.setValueAtTime(ctx.masterGain.gain.value, ctx.currentTime);
            ctx.masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.015);
          }
          setTimeout(() => {
            try { ctx.close(); } catch (e) {}
          }, 20);
        }
      } catch (e) {}
      audioContextRef.current = null;
    }
  };

  // Lock body scroll and stop audio when closed
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setStage(0);
      stopAudio();
    }
    return () => {
      document.body.style.overflow = '';
      stopAudio();
    };
  }, [isOpen]);

  // Realistic Physical Fan Spin-Down Multi-Pulse Airflow Engine:
  // Synthesizes 3 distinct physical airflow layers (low pressure wave, mid vortex whoo, high air shear)
  // precisely modeling a spinning ceiling fan decelerating after being switched off + delayed arrival riser
  const playAudioChime = () => {
    if (!enableSound || typeof window === 'undefined') return;
    try {
      stopAudio();

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      audioContextRef.current = ctx;

      const t0 = ctx.currentTime;

      // Master output bus with smooth dynamics limiting for rich, clean, punchy acoustic airflow
      const masterCompressor = ctx.createDynamicsCompressor();
      masterCompressor.threshold.setValueAtTime(-12, t0);
      masterCompressor.knee.setValueAtTime(8, t0);
      masterCompressor.ratio.setValueAtTime(3.0, t0);
      masterCompressor.attack.setValueAtTime(0.003, t0);
      masterCompressor.release.setValueAtTime(0.08, t0);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.75, t0);
      ctx.masterGain = masterGain;

      masterCompressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // --- Physical Deceleration Airflow Pulses ---
      // Rhythm: FAST -> FAST -> FAST -> MEDIUM -> MEDIUM -> SLOW -> VERY SLOW -> STOP
      const fanPulses = [
        // 0-20%: Rapid fan spin (close pulses forming continuous airy flutter)
        { offset: 0.08, width: 0.100, lowFreq: 90, midFreq: 580, highCut: 4200, gain: 0.55, pan: -0.30 },
        { offset: 0.20, width: 0.110, lowFreq: 82, midFreq: 530, highCut: 3800, gain: 0.50, pan: 0.25 },
        { offset: 0.35, width: 0.125, lowFreq: 75, midFreq: 480, highCut: 3400, gain: 0.44, pan: -0.20 },
        // 20-40%: Medium airflow pulses, increasing separation
        { offset: 0.54, width: 0.150, lowFreq: 68, midFreq: 420, highCut: 2900, gain: 0.38, pan: 0.15 },
        { offset: 0.78, width: 0.180, lowFreq: 60, midFreq: 370, highCut: 2400, gain: 0.32, pan: -0.10 }, // Reveal pass
        // 40-65%: Slower, distinct "whoo... whoo" airflow gusts
        { offset: 1.08, width: 0.220, lowFreq: 52, midFreq: 320, highCut: 1900, gain: 0.24, pan: 0.07 },
        // 65-85%: Slow, soft, wide air movement
        { offset: 1.46, width: 0.280, lowFreq: 44, midFreq: 270, highCut: 1500, gain: 0.16, pan: -0.04 },
        // 85-100%: Weak final air glide -> natural silence
        { offset: 1.95, width: 0.340, lowFreq: 36, midFreq: 220, highCut: 1100, gain: 0.09, pan: 0.00 }
      ];

      // High-resolution multi-pole pink noise buffer (5.0s length)
      const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 5.0), ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < noiseData.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        noiseData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14;
        b6 = white * 0.115926;
      }

      // Synthesize each individual fan airflow pulse with 3 distinct aerodynamic layers
      fanPulses.forEach((pulse) => {
        const tCenter = t0 + pulse.offset;
        const tStart = Math.max(t0, tCenter - pulse.width * 0.38);
        const tEnd = tCenter + pulse.width * 0.62;

        // --- LAYER 1: Low-Frequency Pressure Wave ("Air Push") ---
        const lowOsc = ctx.createOscillator();
        lowOsc.type = 'sine';
        lowOsc.frequency.setValueAtTime(pulse.lowFreq, tStart);
        lowOsc.frequency.exponentialRampToValueAtTime(pulse.lowFreq * 0.85, tEnd);

        const lowGain = ctx.createGain();
        lowGain.gain.setValueAtTime(0.0001, tStart);
        lowGain.gain.linearRampToValueAtTime(pulse.gain * 0.45, tCenter);
        lowGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        // --- LAYER 2: Mid Airflow ("Whoo" Blade Wake Vortex) ---
        const midNoise = ctx.createBufferSource();
        midNoise.buffer = noiseBuffer;

        const midFilter = ctx.createBiquadFilter();
        midFilter.type = 'bandpass';
        midFilter.Q.setValueAtTime(1.4, tStart);
        midFilter.frequency.setValueAtTime(pulse.midFreq * 0.92, tStart);
        midFilter.frequency.linearRampToValueAtTime(pulse.midFreq, tCenter);
        midFilter.frequency.exponentialRampToValueAtTime(pulse.midFreq * 0.80, tEnd);

        const midGain = ctx.createGain();
        midGain.gain.setValueAtTime(0.0001, tStart);
        midGain.gain.linearRampToValueAtTime(pulse.gain * 0.90, tCenter);
        midGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        // --- LAYER 3: High Air Turbulence / Shear ("Shhhh/Whhhh" Texture) ---
        const highNoise = ctx.createBufferSource();
        highNoise.buffer = noiseBuffer;

        const highHp = ctx.createBiquadFilter();
        highHp.type = 'highpass';
        highHp.frequency.setValueAtTime(1600, tStart);

        const highLp = ctx.createBiquadFilter();
        highLp.type = 'lowpass';
        highLp.frequency.setValueAtTime(pulse.highCut, tStart);

        const highGain = ctx.createGain();
        highGain.gain.setValueAtTime(0.0001, tStart);
        highGain.gain.linearRampToValueAtTime(pulse.gain * 0.35, tCenter);
        highGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        // Sub-mixer node for this fan pulse
        const pulseMixer = ctx.createGain();
        pulseMixer.gain.setValueAtTime(1.0, tStart);

        lowOsc.connect(lowGain);
        lowGain.connect(pulseMixer);

        midNoise.connect(midFilter);
        midFilter.connect(midGain);
        midGain.connect(pulseMixer);

        highNoise.connect(highHp);
        highHp.connect(highLp);
        highLp.connect(highGain);
        highGain.connect(pulseMixer);

        // Stereo Panning for physical rotation tracking
        if (ctx.createStereoPanner) {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(pulse.pan, tCenter);
          pulseMixer.connect(panner);
          panner.connect(masterCompressor);
        } else {
          pulseMixer.connect(masterCompressor);
        }

        lowOsc.start(tStart);
        lowOsc.stop(tEnd);

        midNoise.start(tStart);
        midNoise.stop(tEnd);

        highNoise.start(tStart);
        highNoise.stop(tEnd);
      });

      // --- 4. Final Arrival / Reveal Transition Riser Whoosh (Start time: t = 2.60s, Duration: 1.0s) ---
      // Triggered at 2.6s as the badge settles into its stationary showcase position
      const tRiser = t0 + 2.60;
      const riserDuration = 1.0;
      const tRiserPeak = tRiser + 0.65;
      const tRiserEnd = tRiser + riserDuration;

      // 4A. Noise-based fast riser sweep
      const riserNoise = ctx.createBufferSource();
      riserNoise.buffer = noiseBuffer;

      const riserFilter = ctx.createBiquadFilter();
      riserFilter.type = 'bandpass';
      riserFilter.Q.setValueAtTime(2.0, tRiser);
      riserFilter.frequency.setValueAtTime(280, tRiser);
      riserFilter.frequency.exponentialRampToValueAtTime(1550, tRiserPeak);
      riserFilter.frequency.exponentialRampToValueAtTime(450, tRiserEnd);

      const riserSheen = ctx.createBiquadFilter();
      riserSheen.type = 'highshelf';
      riserSheen.frequency.setValueAtTime(3600, tRiser);
      riserSheen.gain.setValueAtTime(5.0, tRiser);

      const riserGain = ctx.createGain();
      riserGain.gain.setValueAtTime(0.0001, tRiser);
      riserGain.gain.exponentialRampToValueAtTime(0.55, tRiserPeak);
      riserGain.gain.exponentialRampToValueAtTime(0.0001, tRiserEnd);

      // 4B. Subtle low-end arrival weight
      const riserSub = ctx.createOscillator();
      riserSub.type = 'sine';
      riserSub.frequency.setValueAtTime(75, tRiser);
      riserSub.frequency.exponentialRampToValueAtTime(40, tRiserEnd);

      const riserSubGain = ctx.createGain();
      riserSubGain.gain.setValueAtTime(0.0001, tRiser);
      riserSubGain.gain.linearRampToValueAtTime(0.28, tRiserPeak);
      riserSubGain.gain.exponentialRampToValueAtTime(0.0001, tRiserEnd);

      riserNoise.connect(riserFilter);
      riserFilter.connect(riserSheen);
      riserSheen.connect(riserGain);
      riserGain.connect(masterCompressor);

      riserSub.connect(riserSubGain);
      riserSubGain.connect(masterCompressor);

      riserNoise.start(tRiser);
      riserNoise.stop(tRiserEnd);

      riserSub.start(tRiser);
      riserSub.stop(tRiserEnd);

      // Clean up AudioContext lifecycle after all airflow and the final arrival riser finish
      setTimeout(() => {
        if (audioContextRef.current === ctx) {
          try { ctx.close(); } catch (e) {}
          audioContextRef.current = null;
        }
      }, 4200);
    } catch (e) {
      // Audio blocked or unsupported
    }
  };

  // Main stage progression timer using ANIMATION_TIMELINE single source of truth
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

    const t1 = setTimeout(() => setStage(2), ANIMATION_TIMELINE.STAGE_2_ROTATION * 1000);
    const t2 = setTimeout(() => setStage(3), ANIMATION_TIMELINE.STAGE_3_REVEAL * 1000);
    const t3 = setTimeout(() => setStage(4), ANIMATION_TIMELINE.STAGE_4_DETAILS * 1000);
    const t4 = setTimeout(() => setStage(5), ANIMATION_TIMELINE.STAGE_5_IDLE * 1000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      stopAudio();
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
        bloomGrad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
        bloomGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.1)');
        bloomGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        bloomGrad.addColorStop(0, 'rgba(255, 215, 0, 0.22)');
        bloomGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.08)');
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

          {/* Ambient Background Radial Glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: stage >= 1 ? 0.35 : 0, scale: stage >= 1 ? 1.1 : 0.8 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="absolute w-[600px] h-[600px] rounded-full bg-radial from-amber-500/20 via-yellow-400/10 dark:from-amber-400/25 dark:via-yellow-500/10 to-transparent blur-3xl pointer-events-none z-0"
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
              <div className="absolute w-56 h-56 bg-amber-500/20 dark:bg-amber-500/25 rounded-full blur-3xl pointer-events-none z-0" />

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
