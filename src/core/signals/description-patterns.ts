import type { SignalModule } from '../types';
import { AI_TOOL_KEYWORDS, DESCRIPTION_BOILERPLATE, SPAM_LINK_DOMAINS } from '../../data/patterns';
import { clamp01, resolveWeight } from './util';

const URL_RE = /https?:\/\/[^\s)]+/gi;

/**
 * Description fingerprints of low-effort/mill uploads: dense affiliate/shortened
 * links + copy-paste boilerplate footers. Legitimate creators also use affiliate
 * links, so this is weighted modestly and flagged high false-positive.
 */
export const descriptionSpamSignal: SignalModule = {
  id: 'description-template-affiliate-spam',
  name: 'Spammy/templated description',
  category: 'mill',
  tier: 'inferential',
  defaultWeight: 0.3,
  evaluate(data, config) {
    const desc = data.description?.trim();
    if (!desc) return null;

    const urls = desc.match(URL_RE) ?? [];
    const spamLinks = urls.filter((u) => SPAM_LINK_DOMAINS.some((d) => u.includes(d)));
    const boilerplateHits = DESCRIPTION_BOILERPLATE.filter((re) => re.test(desc)).length;

    const linkScore = clamp01(spamLinks.length / 4); // 4+ shortener links -> max
    const boilerScore = clamp01(boilerplateHits / 2); // 2+ boilerplate blocks -> max
    const value = clamp01(linkScore * 0.6 + boilerScore * 0.4);
    if (value < 0.2) return null;

    const parts: string[] = [];
    if (spamLinks.length > 0) parts.push(`${spamLinks.length} shortener/affiliate links`);
    if (boilerplateHits > 0) parts.push(`${boilerplateHits} boilerplate block(s)`);

    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Description shows mill fingerprints: ${parts.join(', ')}.`,
    };
  },
};

/**
 * Explicit AI-tool mentions / self-disclosure in the description. A creator naming
 * the tool is a fairly strong AI signal, distinct from YouTube's disclosure flag.
 */
export const aiToolMentionSignal: SignalModule = {
  id: 'description-ai-tool-mentions',
  name: 'AI-tool mention in description',
  category: 'ai',
  tier: 'inferential',
  defaultWeight: 0.4,
  evaluate(data, config) {
    const desc = data.description?.toLowerCase();
    if (!desc) return null;

    const matched = AI_TOOL_KEYWORDS.filter((kw) => desc.includes(kw));
    if (matched.length === 0) return null;

    const value = clamp01(0.6 + (matched.length - 1) * 0.2);
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Description self-discloses AI tooling: "${matched[0]}"${
        matched.length > 1 ? ` (+${matched.length - 1} more)` : ''
      }.`,
    };
  },
};
