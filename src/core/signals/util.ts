import type { AnalysisConfig } from '../types';

/** Clamp a number into the 0..1 range. */
export function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

/** Resolve a signal's effective weight, honoring per-signal user overrides. */
export function resolveWeight(id: string, defaultWeight: number, config: AnalysisConfig): number {
  const override = config.weightOverrides?.[id];
  return typeof override === 'number' ? override : defaultWeight;
}
