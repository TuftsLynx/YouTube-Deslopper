import type { AnalysisConfig, ChannelRef, Thresholds, UserBlockEntry } from '../core/types';
import { DEFAULT_THRESHOLDS, defaultEnabledSignals } from '../core/defaults';
import { AI_CHANNELS, MILL_CHANNELS } from '../data';

/**
 * User-facing, persisted settings. This is the app-level configuration object stored
 * in extension storage; it is distinct from {@link AnalysisConfig}, which is the pure
 * input the detection engine consumes. {@link buildAnalysisConfig} maps one to the other.
 */
export interface Settings {
  /** Master on/off switch. */
  enabled: boolean;
  /** Show the subtle corner badge for badge-level results. */
  showBadge: boolean;
  /** Show the prominent in-page warning for warn-level results. */
  showWarning: boolean;
  /** Allow signals that require extra network requests (e.g. upload cadence). */
  enableNetworkSignals: boolean;
  thresholds: Thresholds;
  /** Per-signal enable flags keyed by signal id. */
  enabledSignals: Record<string, boolean>;
  /** Optional per-signal weight overrides. */
  weightOverrides: Record<string, number>;
  /** Channels the user never wants flagged. */
  allowlist: ChannelRef[];
  /** Channels the user has explicitly flagged. */
  blocklist: UserBlockEntry[];
}

export const SETTINGS_KEY = 'settings';

export function defaultSettings(): Settings {
  return {
    enabled: true,
    showBadge: true,
    showWarning: true,
    enableNetworkSignals: false,
    thresholds: structuredClone(DEFAULT_THRESHOLDS),
    enabledSignals: defaultEnabledSignals(),
    weightOverrides: {},
    allowlist: [],
    blocklist: [],
  };
}

/** Merge stored (possibly partial / older-schema) settings onto current defaults. */
export function normalizeSettings(stored: Partial<Settings> | undefined): Settings {
  const base = defaultSettings();
  if (!stored) return base;
  return {
    ...base,
    ...stored,
    thresholds: { ...base.thresholds, ...stored.thresholds },
    // Keep any newly-added signals enabled-by-default even for older stored blobs.
    enabledSignals: { ...base.enabledSignals, ...stored.enabledSignals },
    weightOverrides: { ...base.weightOverrides, ...stored.weightOverrides },
    allowlist: stored.allowlist ?? base.allowlist,
    blocklist: stored.blocklist ?? base.blocklist,
  };
}

/**
 * Build the pure-engine config from user settings + bundled data. The network signal
 * is force-disabled here unless the user opted in, regardless of its per-signal flag.
 */
export function buildAnalysisConfig(settings: Settings): AnalysisConfig {
  const enabledSignals = { ...settings.enabledSignals };
  if (!settings.enableNetworkSignals) {
    enabledSignals['upload-cadence-volume'] = false;
  }

  return {
    thresholds: settings.thresholds,
    enabledSignals,
    weightOverrides: settings.weightOverrides,
    userAllowlist: settings.allowlist,
    userBlocklist: settings.blocklist,
    aiChannelList: AI_CHANNELS,
    millChannelList: MILL_CHANNELS,
  };
}
