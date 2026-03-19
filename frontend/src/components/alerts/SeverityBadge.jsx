/**
 * SENTINEL-AI — SeverityBadge
 * LOW / MEDIUM / CRITICAL colored pill with optional pulse animation.
 */

import { motion } from 'framer-motion';

const SEVERITY_STYLES = {
  LOW: {
    bg: 'bg-green-500/15',
    text: 'text-green-400',
    border: 'border-green-500/30',
  },
  MEDIUM: {
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  CRITICAL: {
    bg: 'bg-red-500/15',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
};

export default function SeverityBadge({ severity, pulse = false }) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.LOW;

  return (
    <motion.span
      animate={pulse && severity === 'CRITICAL' ? { scale: [1, 1.05, 1] } : {}}
      transition={pulse ? { repeat: Infinity, duration: 2 } : {}}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.bg} ${style.text} ${style.border}`}
    >
      {severity}
    </motion.span>
  );
}
