import type { AnalysisConfig, VideoData } from '../src/core/types';
import { DEFAULT_THRESHOLDS, defaultEnabledSignals } from '../src/core/defaults';

/** Build a complete AnalysisConfig for tests, with everything enabled by default. */
export function makeConfig(overrides: Partial<AnalysisConfig> = {}): AnalysisConfig {
  return {
    thresholds: DEFAULT_THRESHOLDS,
    enabledSignals: { ...defaultEnabledSignals(), 'upload-cadence-volume': true },
    userAllowlist: [],
    userBlocklist: [],
    aiChannelList: [],
    millChannelList: [],
    ...overrides,
  };
}

/** Build a minimal VideoData with sensible neutral defaults. */
export function makeVideo(overrides: Partial<VideoData> = {}): VideoData {
  return {
    videoId: 'vid123',
    title: 'A perfectly ordinary cooking video',
    channel: { channelId: 'UC00000000000000000000', handle: '@ordinary', name: 'Ordinary Cook' },
    description: 'Today we make soup. Enjoy!',
    viewCount: 1000,
    likeCount: 80,
    syntheticDisclosure: { disclosed: false },
    ...overrides,
  };
}
