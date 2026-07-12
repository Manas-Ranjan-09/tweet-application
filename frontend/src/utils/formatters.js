/**
 * Formats ISO date string into relative time e.g., "5m", "2h", "3d" or date e.g. "Jul 10".
 */
export const formatRelativeTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  
  if (diffMs < 0) return 'Just now'; // handle slight time offsets
  
  const diffSecs = Math.floor(diffMs / 1000);
  if (diffSecs < 60) return `${diffSecs}s`;
  
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  
  // Return abbreviated date format for older posts
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/**
 * Compiles number counts into compacted values (e.g. 1500 -> 1.5K, 2400000 -> 2.4M).
 */
export const formatCompactCount = (count) => {
  if (count === undefined || count === null) return '0';
  if (count < 1000) return count.toString();
  if (count < 1000000) return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
};
