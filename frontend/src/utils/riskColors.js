/**
 * SENTINEL-AI — Risk Color Utilities
 * Severity → color class mapping for consistent theming.
 */

export const SEVERITY_COLORS = {
  LOW: {
    text: 'text-green-400',
    bg: 'bg-green-500/15',
    border: 'border-green-500/30',
    fill: '#22c55e',
  },
  MEDIUM: {
    text: 'text-amber-400',
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/30',
    fill: '#f59e0b',
  },
  CRITICAL: {
    text: 'text-red-400',
    bg: 'bg-red-500/15',
    border: 'border-red-500/30',
    fill: '#ef4444',
  },
};

/**
 * Get color classes for a given severity level.
 */
export const getSeverityColors = (severity) =>
  SEVERITY_COLORS[severity] || SEVERITY_COLORS.LOW;

/**
 * Get the fill color (hex) for a risk score (used in charts).
 */
export const getRiskScoreColor = (score) => {
  if (score >= 0.7) return '#ef4444'; // red
  if (score >= 0.4) return '#f59e0b'; // amber
  return '#22c55e'; // green
};

/**
 * Get Tailwind text class for a risk score.
 */
export const getRiskScoreTextClass = (score) => {
  if (score >= 0.7) return 'text-red-400';
  if (score >= 0.4) return 'text-amber-400';
  return 'text-green-400';
};
