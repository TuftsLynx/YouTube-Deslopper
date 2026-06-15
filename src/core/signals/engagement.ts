import type { SignalModule } from '../types';
import { clamp01, resolveWeight } from './util';

/**
 * Anomalously low engagement (likes per view) on a high-view video can hint at
 * inflated views or low-resonance auto-generated content. Very noisy — like counts
 * are rounded, dislikes are hidden, and topic genuinely affects engagement — so this
 * is the weakest mill signal and needs a clearly abnormal ratio before it fires.
 */
export const viewEngagementMismatchSignal: SignalModule = {
  id: 'view-engagement-mismatch',
  name: 'Low engagement for view count',
  category: 'mill',
  tier: 'inferential',
  defaultWeight: 0.2,
  evaluate(data, config) {
    const views = data.viewCount;
    const likes = data.likeCount;
    if (views == null || likes == null) return null;
    // Only meaningful once a video has real reach.
    if (views < 50_000) return null;

    const ratio = likes / views;
    // Healthy videos commonly sit around 2-5% likes/view. Below ~0.3% is suspicious.
    const LOW = 0.003;
    if (ratio >= LOW) return null;

    const value = clamp01((LOW - ratio) / LOW); // approaches 1 as likes -> 0
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Only ${likes.toLocaleString()} likes on ${views.toLocaleString()} views (${(
        ratio * 100
      ).toFixed(2)}%), unusually low engagement.`,
    };
  },
};
