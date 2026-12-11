'use client';

import { motion } from 'motion/react';

/**
 * Hedi, the game's guide: a friendly arrow that points down at the snapshot HEAD is on. Drawn
 * in the same ink-outline style as the rest of the game; blinks now and then.
 */
export function Hedi({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 60" className={className} aria-hidden>
      <path
        d="M10 6h32a5 5 0 0 1 5 5v21L26 54 5 32V11a5 5 0 0 1 5-5z"
        transform="translate(2 2)"
        fill="var(--color-ink)"
      />
      <path
        d="M10 6h32a5 5 0 0 1 5 5v21L26 54 5 32V11a5 5 0 0 1 5-5z"
        fill="var(--color-brand)"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <motion.g
        style={{ transformOrigin: '26px 21px' }}
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4, times: [0, 0.92, 0.96, 1], repeat: Infinity }}
      >
        <circle cx="18" cy="21" r="5.5" fill="#fff" stroke="var(--color-ink)" strokeWidth="2" />
        <circle cx="34" cy="21" r="5.5" fill="#fff" stroke="var(--color-ink)" strokeWidth="2" />
        <circle cx="19" cy="22" r="2.4" fill="var(--color-ink)" />
        <circle cx="35" cy="22" r="2.4" fill="var(--color-ink)" />
      </motion.g>
      <path
        d="M20 32q6 5 12 0"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
