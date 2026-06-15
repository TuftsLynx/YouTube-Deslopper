import type { ChannelListEntry } from '../core/types';
import aiChannelsRaw from './ai-channels.json';
import millChannelsRaw from './mill-channels.json';

interface ChannelListFile {
  version: string;
  source: string;
  axis: 'ai' | 'mill';
  channels: ChannelListEntry[];
}

const aiChannelList = aiChannelsRaw as ChannelListFile;
const millChannelList = millChannelsRaw as ChannelListFile;

/** Bundled list of channels curated as predominantly AI-generated. */
export const AI_CHANNELS: ChannelListEntry[] = aiChannelList.channels;

/** Bundled list of channels curated as content mills. */
export const MILL_CHANNELS: ChannelListEntry[] = millChannelList.channels;

/** Version strings surfaced in the options page for transparency. */
export const LIST_VERSIONS = {
  ai: aiChannelList.version,
  mill: millChannelList.version,
} as const;

export const LIST_SOURCES = {
  ai: aiChannelList.source,
  mill: millChannelList.source,
} as const;
