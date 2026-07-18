import React from 'react';
import { motion } from 'framer-motion';
import { Dumbbell } from 'lucide-react';

export default function BrandedLoader({ size = 'md', theme = 'gold', className = '' }) {
  const sizes = {
    sm: { container: 'p-1.5 border rounded-lg', icon: 'h-4 w-4' },
    md: { container: 'p-3 border-2 rounded-2xl', icon: 'h-8 w-8' },
    lg: { container: 'p-4 border-2 rounded-2xl', icon: 'h-12 w-12' }
  };

  const themes = {
    gold: 'bg-gold/10 text-gold border-gold/25',
    navy: 'bg-navy/10 text-navy border-navy/25',
    light: 'bg-white/10 text-white border-white/20'
  };

  const selected = sizes[size] || sizes.md;
  const isSmall = size === 'sm';
  const themeClass = themes[theme] || themes.gold;

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          rotate: isSmall ? 0 : [0, 5, -5, 0],
          boxShadow: [
            '0 0 0px rgba(212, 163, 89, 0)',
            '0 0 14px rgba(212, 163, 89, 0.2)',
            '0 0 0px rgba(212, 163, 89, 0)'
          ]
        }}
        transition={{
          duration: 2.2,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className={`flex items-center justify-center shrink-0 ${themeClass} ${selected.container}`}
      >
        <Dumbbell className={selected.icon} />
      </motion.div>
      {size === 'lg' && (
        <motion.p
          animate={{ opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="text-[10px] text-gold font-extrabold uppercase tracking-widest mt-1.5"
        >
          Loading MaxxFit...
        </motion.p>
      )}
    </div>
  );
}
