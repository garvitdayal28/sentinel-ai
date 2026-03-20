/**
 * INDRA â€” Formatters
 * Timestamp, score, and byte size formatting helpers.
 */

/**
 * Format an ISO timestamp to a human-readable relative or absolute string.
 */
export const formatTimestamp = (isoString) => {
  if (!isoString) return 'â€”';
  
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

/**
 * Format a full datetime for display in tables/detail views.
 */
export const formatDateTime = (isoString) => {
  if (!isoString) return 'â€”';
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Format bytes to human-readable string (KB, MB, GB).
 */
export const formatBytes = (bytes) => {
  if (bytes === 0 || bytes == null) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * Format a risk score (0.0â€“1.0) as a percentage.
 */
export const formatRiskScore = (score) => {
  if (score == null) return 'â€”';
  return `${(score * 100).toFixed(0)}%`;
};

/**
 * Format a risk score as a number with 2 decimal places.
 */
export const formatScore = (score) => {
  if (score == null) return 'â€”';
  return score.toFixed(2);
};
