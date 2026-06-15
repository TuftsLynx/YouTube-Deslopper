import type { SignalModule } from '../types';
import { CAPS_WHITELIST, TITLE_TEMPLATE_PATTERNS } from '../../data/patterns';
import { clamp01, resolveWeight } from './util';

/**
 * Templated / clickbait title scaffolds. Inferential and heavily confounded by genre,
 * so it is weighted low and its value scales with how MANY independent patterns hit
 * (one match is weak; several is a stronger smell).
 */
export const titleTemplateSignal: SignalModule = {
  id: 'title-template-pattern',
  name: 'Templated/clickbait title',
  category: 'both',
  tier: 'inferential',
  defaultWeight: 0.3,
  evaluate(data, config) {
    const title = data.title?.trim();
    if (!title) return null;

    const hits = TITLE_TEMPLATE_PATTERNS.filter((p) => p.regex.test(title));
    if (hits.length === 0) return null;

    // 1 pattern -> 0.5, 2 -> 0.8, 3+ -> ~1.0.
    const value = clamp01(0.5 + (hits.length - 1) * 0.3);
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Title matches ${hits.length} clickbait pattern${hits.length > 1 ? 's' : ''}: ${hits
        .map((h) => h.label)
        .join(', ')}.`,
    };
  },
};

const WORD_RE = /[A-Za-z0-9']+/g;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

function countMatches(s: string, re: RegExp): number {
  const m = s.match(re);
  return m ? m.length : 0;
}

/**
 * "Shoutiness": ALL CAPS ratio, emoji density, and runs of !!!/??? — engagement-bait
 * formatting typical of mills. Computed as a normalized 0..1 score from sub-metrics.
 */
export const titleShoutinessSignal: SignalModule = {
  id: 'title-keyword-stuffing-caps-emoji',
  name: 'Shouty/keyword-stuffed title',
  category: 'mill',
  tier: 'inferential',
  defaultWeight: 0.25,
  evaluate(data, config) {
    const title = data.title?.trim();
    if (!title) return null;

    const words = title.match(WORD_RE) ?? [];
    if (words.length === 0) return null;

    const capsWords = words.filter(
      (w) => w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w) && !CAPS_WHITELIST.has(w),
    );
    const capsRatio = capsWords.length / words.length;

    const emojiCount = countMatches(title, EMOJI_RE);
    const bangRuns = countMatches(title, /[!?]{2,}/g);

    // Weighted blend of the sub-metrics, each saturating quickly.
    const capsScore = clamp01(capsRatio / 0.5); // 50%+ caps -> max
    const emojiScore = clamp01(emojiCount / 3); // 3+ emoji -> max
    const bangScore = clamp01(bangRuns / 1); // any !!/?? run -> max

    const value = clamp01(capsScore * 0.6 + emojiScore * 0.25 + bangScore * 0.15);
    if (value < 0.2) return null; // ignore titles that are barely shouty

    const parts: string[] = [];
    if (capsScore > 0) parts.push(`${Math.round(capsRatio * 100)}% ALL-CAPS words`);
    if (emojiCount > 0) parts.push(`${emojiCount} emoji`);
    if (bangRuns > 0) parts.push('repeated !!/??');

    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Title formatting looks engagement-baity: ${parts.join(', ')}.`,
    };
  },
};
