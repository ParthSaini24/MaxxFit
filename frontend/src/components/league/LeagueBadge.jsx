import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Award, Zap, Flame, Crown, Gem, Star, Trophy } from 'lucide-react';

const TIER_CONFIG = {
  rookie: {
    color: '#8E44AD',
    bgGradient: 'from-purple-600/30 to-purple-900/40',
    border: 'border-purple-500/50',
    text: 'text-purple-400',
    glowColor: 'rgba(142, 68, 173, 0.4)',
    icon: Shield
  },
  lifter: {
    color: '#3498DB',
    bgGradient: 'from-blue-600/30 to-blue-900/40',
    border: 'border-blue-500/50',
    text: 'text-blue-400',
    glowColor: 'rgba(52, 152, 219, 0.4)',
    icon: Zap
  },
  athlete: {
    color: '#2ECC71',
    bgGradient: 'from-emerald-600/30 to-emerald-900/40',
    border: 'border-emerald-500/50',
    text: 'text-emerald-400',
    glowColor: 'rgba(46, 204, 113, 0.4)',
    icon: Award
  },
  warrior: {
    color: '#E67E22',
    bgGradient: 'from-amber-600/30 to-amber-900/40',
    border: 'border-amber-500/50',
    text: 'text-amber-400',
    glowColor: 'rgba(230, 126, 34, 0.4)',
    icon: Flame
  },
  beast: {
    color: '#E74C3C',
    bgGradient: 'from-red-600/30 to-red-900/40',
    border: 'border-red-500/50',
    text: 'text-red-400',
    glowColor: 'rgba(231, 76, 60, 0.4)',
    icon: Flame
  },
  titan: {
    color: '#9B59B6',
    bgGradient: 'from-violet-600/30 to-indigo-900/40',
    border: 'border-violet-500/50',
    text: 'text-violet-400',
    glowColor: 'rgba(155, 89, 182, 0.4)',
    icon: Crown
  },
  alpha: {
    color: '#1ABC9C',
    bgGradient: 'from-teal-600/30 to-cyan-900/40',
    border: 'border-teal-500/50',
    text: 'text-teal-400',
    glowColor: 'rgba(26, 188, 156, 0.4)',
    icon: Gem
  },
  elite: {
    color: '#F1C40F',
    bgGradient: 'from-yellow-500/30 to-amber-800/40',
    border: 'border-yellow-500/50',
    text: 'text-yellow-400',
    glowColor: 'rgba(241, 196, 15, 0.4)',
    icon: Crown
  },
  legend: {
    color: '#E67E22',
    bgGradient: 'from-orange-500/30 to-red-800/40',
    border: 'border-orange-500/50',
    text: 'text-orange-400',
    glowColor: 'rgba(230, 126, 34, 0.4)',
    icon: Star
  },
  maxxfit_legend: {
    color: '#FFD700',
    bgGradient: 'from-amber-400/40 via-yellow-600/50 to-neutral-900/90',
    border: 'border-yellow-400',
    text: 'text-yellow-300',
    glowColor: 'rgba(255, 215, 0, 0.6)',
    icon: Trophy,
    isMetallic: true
  }
};

const SIZE_MAP = {
  sm: { box: 'w-10 sm:w-14 h-12 sm:h-16', icon: 20, text: 'text-xs', levelText: 'text-[8px] sm:text-[9px]' },
  md: { box: 'w-20 sm:w-24 h-24 sm:h-28', icon: 32, text: 'text-sm', levelText: 'text-[9px] sm:text-[10px]' },
  lg: { box: 'w-28 sm:w-36 h-32 sm:h-40', icon: 44, text: 'text-base', levelText: 'text-xs' },
  xl: { box: 'w-44 sm:w-56 md:w-64 h-48 sm:h-64 md:h-72', icon: 70, text: 'text-lg sm:text-xl', levelText: 'text-xs sm:text-sm' }
};

const romanMap = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };
const maxLevelByTier = {
  rookie: 3,
  lifter: 3,
  athlete: 3,
  warrior: 3,
  beast: 3,
  titan: 4,
  alpha: 1,
  elite: 1,
  legend: 1,
  maxxfit_legend: 1
};

const getBadgeFileName = (league, tierKey, level) => {
  if (tierKey === 'maxxfit_legend') return 'maxxfit-legend.png';
  if (tierKey === 'alpha') return 'alpha.png';
  if (tierKey === 'elite') return 'elite.png';
  if (tierKey === 'legend') return 'legend.png';

  if (typeof league === 'object' && league?.badge) {
    const b = league.badge.toLowerCase();
    if (b === 'maxxfit-legend') return 'maxxfit-legend.png';
    if (b === 'alpha') return 'alpha.png';
    if (b === 'elite') return 'elite.png';
    if (b === 'legend') return 'legend.png';

    const parts = b.split(/[-_]/);
    if (parts.length === 2) {
      const numMap = { '1': 'I', '2': 'II', '3': 'III', '4': 'IV' };
      const rom = numMap[parts[1]] || parts[1].toUpperCase();
      return `${parts[0]}-${rom}.png`;
    }
  }

  const maxLvl = maxLevelByTier[tierKey] || 3;
  const clampedLvl = Math.min(Math.max(1, level), maxLvl);
  const roman = romanMap[clampedLvl] || 'I';
  return `${tierKey}-${roman}.png`;
};

export const LeagueBadge = ({
  league,
  xp = 0,
  stars = 0,
  size = 'md',
  showStars = true,
  showLevelTag = true,
  animate = true,
  onClick,
  className = ''
}) => {
  const [imgError, setImgError] = useState(false);
  let tierKey = 'rookie';
  let leagueName = 'Rookie I';
  let level = 1;

  if (typeof league === 'object' && league !== null) {
    tierKey = (league.tier || 'rookie').toLowerCase();
    if (league.id === 'maxxfit_legend') tierKey = 'maxxfit_legend';
    leagueName = league.name || 'Rookie I';
    level = league.level || 1;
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

    if (lower.includes('iv') || lower.includes('4')) level = 4;
    else if (lower.includes('iii') || lower.includes('3')) level = 3;
    else if (lower.includes('ii') || lower.includes('2')) level = 2;
    else if (lower.includes('i') || lower.includes('1')) level = 1;
  }

  const config = TIER_CONFIG[tierKey] || TIER_CONFIG.rookie;
  const sizeConfig = SIZE_MAP[size] || SIZE_MAP.md;
  const IconComp = config.icon;
  const badgeFileName = getBadgeFileName(league, tierKey, level);

  useEffect(() => {
    setImgError(false);
  }, [badgeFileName]);

  const calculatedStars = stars > 0 ? stars : (xp >= 9000 ? Math.floor((xp - 9000) / 100) : 0);

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <motion.div
        whileHover={animate ? { scale: 1.05, rotate: 1 } : {}}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        onClick={onClick}
        className={`relative flex items-center justify-center ${sizeConfig.box} ${onClick ? 'cursor-pointer' : ''}`}
      >
        {/* Full badge PNG image directly - NO shaded halo, NO box container, NO boundary */}
        {!imgError ? (
          <img
            src={`/badges/${badgeFileName}`}
            alt={leagueName}
            onError={(e) => {
              const currentSrc = e.target.src;
              if (currentSrc.endsWith('.png') && !currentSrc.includes('?fb=1')) {
                e.target.src = currentSrc.replace(/\.png$/, '.jpeg') + '?fb=1';
              } else if (currentSrc.endsWith('.jpeg') && !currentSrc.includes('?fb=1')) {
                e.target.src = currentSrc.replace(/\.jpeg$/, '.png') + '?fb=1';
              } else {
                setImgError(true);
              }
            }}
            className="w-full h-full object-contain z-10 transition-transform hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center z-10">
            <IconComp size={sizeConfig.icon} className={`${config.text}`} />
          </div>
        )}

        {/* Level numeral badge tag (optional) */}
        {showLevelTag && level > 0 && tierKey !== 'maxxfit_legend' && tierKey !== 'alpha' && tierKey !== 'elite' && tierKey !== 'legend' && (
          <span className={`absolute -bottom-0.5 -right-0.5 sm:-bottom-1 sm:-right-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-slate-950/90 border ${config.border} font-extrabold ${config.text} ${sizeConfig.levelText} leading-none shadow-xl z-20`}>
            {['', 'I', 'II', 'III', 'IV'][level] || level}
          </span>
        )}
      </motion.div>

      {/* MaxxFit Legend Stars display */}
      {showStars && calculatedStars > 0 && (
        <div className="flex items-center gap-0.5 mt-1 z-20">
          <span className="text-yellow-400 text-xs font-bold tracking-tight flex items-center">
            <Star size={12} className="fill-yellow-400 text-yellow-400 inline mr-0.5" />
            {calculatedStars > 1 ? `x${calculatedStars}` : '⭐'}
          </span>
        </div>
      )}
    </div>
  );
};

export default React.memo(LeagueBadge);

