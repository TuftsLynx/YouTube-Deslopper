import type { AxisResult, AxisThresholds, Axis, Confidence, Level, SignalResult } from './types';
import { clamp01 } from './signals/util';

/**
 * Combined inferential signals can never exceed this score. Crossing into
 * "prominent warning" territory therefore REQUIRES a first-party, curated, or user
 * signal — this is the core anti-false-positive guarantee of the engine.
 */
export const INFERENTIAL_CEILING = 0.6;

const HIGH_TIERS = new Set(['firstParty', 'curated', 'user']);

/** A single signal's bounded contribution probability for noisy-OR. */
export function contribution(result: SignalResult): number {
  return clamp01(result.value * result.weight);
}

/**
 * Combine a set of independent signal contributions for one axis using a noisy-OR:
 * `score = 1 - Π(1 - p_i)`.
 *
 * Noisy-OR is chosen over a weighted sum because it stays bounded in 0..1 without
 * ad-hoc normalization, lets multiple weak independent signals accumulate
 * realistically, and never lets a pile of low-quality heuristics deterministically
 * max out the score.
 */
export function combineAxis(results: SignalResult[], axis: Axis): number {
  const relevant = results.filter((r) => r.category === axis || r.category === 'both');
  if (relevant.length === 0) return 0;

  const product = relevant.reduce((acc, r) => acc * (1 - contribution(r)), 1);
  let score = 1 - product;

  // Apply the inferential ceiling unless a trustworthy signal backs this axis.
  const hasHighTier = relevant.some((r) => HIGH_TIERS.has(r.tier));
  if (!hasHighTier) {
    score = Math.min(score, INFERENTIAL_CEILING);
  }

  return clamp01(score);
}

/** Map a score to a presentation level using the axis thresholds. */
export function levelFor(score: number, thresholds: AxisThresholds): Level {
  if (score >= thresholds.warn) return 'warn';
  if (score >= thresholds.badge) return 'badge';
  return 'none';
}

/**
 * Confidence reflects the QUALITY of the evidence, not its magnitude, so the UI can
 * distinguish a 0.7 backed by YouTube's disclosure from a 0.7 built of soft guesses.
 */
export function confidenceFor(results: SignalResult[], axis: Axis): Confidence {
  const relevant = results.filter((r) => r.category === axis || r.category === 'both');
  if (relevant.length === 0) return 'low';
  if (relevant.some((r) => HIGH_TIERS.has(r.tier))) return 'high';
  return relevant.length >= 2 ? 'medium' : 'low';
}

/** Build the full per-axis result (score + confidence + level). */
export function axisResult(
  results: SignalResult[],
  axis: Axis,
  thresholds: AxisThresholds,
): AxisResult {
  const score = combineAxis(results, axis);
  return {
    score,
    confidence: confidenceFor(results, axis),
    level: levelFor(score, thresholds),
  };
}
