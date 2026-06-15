import type { Thresholds } from './types';
import { ALL_SIGNALS } from './signals';

/**
 * Default thresholds. Mill thresholds sit slightly higher than AI because mill
 * signals are individually noisier and the social cost of mislabeling a human
 * creator a "content mill" is high. Below the badge thresholds we render nothing —
 * silence is the default to minimize false-positive harm.
 */
export const DEFAULT_THRESHOLDS: Thresholds = {
  ai: { badge: 0.45, warn: 0.7 },
  mill: { badge: 0.5, warn: 0.75 },
};

/**
 * Signals that are OFF by default because they require extra network requests the
 * watch page doesn't provide (and carry high false-positive risk).
 */
export const NETWORK_SIGNAL_IDS = ['upload-cadence-volume'] as const;

/** Build the default per-signal enable map from the registry. */
export function defaultEnabledSignals(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const signal of ALL_SIGNALS) {
    map[signal.id] = !NETWORK_SIGNAL_IDS.includes(signal.id as (typeof NETWORK_SIGNAL_IDS)[number]);
  }
  return map;
}
