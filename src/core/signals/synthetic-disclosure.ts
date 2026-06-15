import type { SignalModule } from '../types';
import { resolveWeight } from './util';

/**
 * The single strongest first-party AI signal: YouTube's "altered or synthetic
 * content" disclosure. This is an assertion by the creator (or YouTube's own
 * auto-labeling), not an inference — so it gets a high weight and `firstParty` tier.
 *
 * Note: the disclosure also covers benign edits, so the evidence string deliberately
 * says "YouTube/creator disclosed" rather than claiming the video "is AI".
 */
export const syntheticDisclosureSignal: SignalModule = {
  id: 'yt-synthetic-disclosure',
  name: 'YouTube altered/synthetic content disclosure',
  category: 'ai',
  tier: 'firstParty',
  defaultWeight: 0.85,
  evaluate(data, config) {
    const disclosure = data.syntheticDisclosure;
    if (!disclosure?.disclosed) return null;

    const sourceLabel =
      disclosure.source === 'creator'
        ? 'The creator disclosed'
        : disclosure.source === 'auto'
          ? 'YouTube auto-labeled'
          : 'YouTube/the creator disclosed';

    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value: 1,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `${sourceLabel} this as altered or synthetic content${
        disclosure.matchedSignal ? ` (matched: "${disclosure.matchedSignal}")` : ''
      }.`,
    };
  },
};
