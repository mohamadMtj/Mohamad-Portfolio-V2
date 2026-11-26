/**
 * Duration (in ms) for the statistics counter animation (within 800–1200ms).
 */
export const STATS_COUNT_DURATION_MS = 950;

/**
 * Smooth, restrained ease-out quartic curve without overshoot or bounce.
 *
 * @param {number} progress - Normalized progress in [0, 1]
 * @returns {number} Eased progress in [0, 1]
 */
export function easeOutQuart(progress) {
  const clamped = Math.min(1, Math.max(0, Number(progress) || 0));
  return 1 - Math.pow(1 - clamped, 4);
}

/**
 * Computes the interpolated integer display value for a given elapsed duration.
 * Clamps cleanly to the exact target value once duration completes.
 *
 * @param {number} targetValue
 * @param {number} elapsedMs
 * @param {number} [durationMs=STATS_COUNT_DURATION_MS]
 * @returns {number}
 */
export function computeAnimatedStatValue(
  targetValue,
  elapsedMs,
  durationMs = STATS_COUNT_DURATION_MS
) {
  const numericTarget = Number(targetValue);
  if (!Number.isFinite(numericTarget) || numericTarget <= 0) return 0;
  if (elapsedMs <= 0) return 0;
  if (elapsedMs >= durationMs || durationMs <= 0) return numericTarget;

  const progress = easeOutQuart(elapsedMs / durationMs);
  return Math.min(numericTarget, Math.round(numericTarget * progress));
}
