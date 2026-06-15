import type { SignalModule } from '../types';
import { clamp01, resolveWeight } from './util';

/**
 * Sustained upload rates far above human production capacity indicate an automated
 * pipeline / mill. This requires an extra fetch of the channel's videos feed, so it
 * only fires when the (opt-in) network enrichment has populated `uploadsPerDay`.
 * High false-positive risk (news/clip channels upload many times daily), hence the
 * modest weight and a generous floor before it contributes.
 */
export const uploadCadenceSignal: SignalModule = {
  id: 'upload-cadence-volume',
  name: 'High upload cadence',
  category: 'mill',
  tier: 'inferential',
  defaultWeight: 0.55,
  evaluate(data, config) {
    const perDay = data.uploadsPerDay;
    if (perDay == null || !Number.isFinite(perDay) || perDay <= 0) return null;

    // ~1/day is unremarkable; 3/day notable; 10+/day strongly automated.
    if (perDay < 3) return null;
    const value = clamp01((perDay - 3) / 9); // 3 -> 0, 12 -> 1

    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Channel publishes roughly ${perDay.toFixed(1)} videos/day, well above typical human output.`,
    };
  },
};
