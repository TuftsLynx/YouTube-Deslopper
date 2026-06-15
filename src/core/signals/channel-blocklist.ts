import type { ChannelListEntry, SignalModule } from '../types';
import { findChannel } from '../channel-match';
import { resolveWeight } from './util';

function describeMatch(entry: ChannelListEntry): string {
  if (entry.note) return entry.note;
  const id = entry.handle ?? entry.name ?? entry.channelId ?? 'this channel';
  return `${id} is on the curated list`;
}

/**
 * Membership in the bundled, community-curated list of predominantly AI-generated
 * channels. Keyed on immutable channelId first (see channel-match). `curated` tier:
 * a human judgment, strong but fallible — hence appealable and user-overridable.
 */
export const aiChannelBlocklistSignal: SignalModule = {
  id: 'bundled-ai-channel-blocklist',
  name: 'Known AI channel list',
  category: 'ai',
  tier: 'curated',
  defaultWeight: 0.8,
  evaluate(data, config) {
    const match = findChannel(data.channel, config.aiChannelList);
    if (!match) return null;
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value: 1,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Channel is on the bundled AI-channel list: ${describeMatch(match)}.`,
    };
  },
};

/** Membership in the bundled content-mill channel list. */
export const millChannelBlocklistSignal: SignalModule = {
  id: 'bundled-mill-channel-blocklist',
  name: 'Known content-mill channel list',
  category: 'mill',
  tier: 'curated',
  defaultWeight: 0.75,
  evaluate(data, config) {
    const match = findChannel(data.channel, config.millChannelList);
    if (!match) return null;
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      tier: this.tier,
      value: 1,
      weight: resolveWeight(this.id, this.defaultWeight, config),
      evidence: `Channel is on the bundled content-mill list: ${describeMatch(match)}.`,
    };
  },
};
