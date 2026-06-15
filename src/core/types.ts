/**
 * Core type definitions for the detection engine.
 *
 * Everything in `src/core` is PURE: no DOM, no `chrome.*`/`browser.*`, no network.
 * It takes plain data in and returns plain data out, which makes the heuristics
 * fully unit-testable and reusable. The content script is responsible for turning
 * the messy YouTube page into a {@link VideoData} object and for acting on the
 * {@link DetectionResult} this engine returns.
 */

/** The two orthogonal things we score a video on. */
export type Axis = 'ai' | 'mill';

/** A signal can target one axis or contribute to both. */
export type SignalCategory = Axis | 'both';

/**
 * How trustworthy a signal's verdict is, independent of its numeric strength.
 *
 * - `firstParty`  — an assertion by YouTube/the creator (e.g. the synthetic-content
 *                   disclosure). Highest trust.
 * - `curated`     — membership in a human-maintained list shipped with the extension.
 * - `user`        — an explicit action by this user (allow/block). Treated as truth.
 * - `inferential` — a heuristic guess from public metadata. Lowest trust; capped so it
 *                   can never alone trigger a prominent warning.
 */
export type ConfidenceTier = 'firstParty' | 'curated' | 'user' | 'inferential';

/** Qualitative confidence shown next to a score so a soft 0.7 reads differently than a hard 0.7. */
export type Confidence = 'low' | 'medium' | 'high';

/** Presentation severity derived from a score crossing the configured thresholds. */
export type Level = 'none' | 'badge' | 'warn';

/** A reference to a channel by any of the identifiers we might have scraped. */
export interface ChannelRef {
  /** Immutable `UC...` id. Preferred match key — handles and names are mutable. */
  channelId?: string | null;
  /** Canonical `@handle` (without the leading slash). */
  handle?: string | null;
  /** Visible display name. Weakest identifier; used only as a last resort. */
  name?: string | null;
}

/** An entry in a bundled or user-maintained channel list. */
export interface ChannelListEntry extends ChannelRef {
  /** Free-form provenance note shown in evidence ("community-reported", etc.). */
  note?: string;
  /** ISO date the entry was added. */
  addedAt?: string;
}

/** A user blocklist entry tags which axis the user is asserting. */
export interface UserBlockEntry extends ChannelRef {
  axis: SignalCategory;
}

/** YouTube's "altered or synthetic content" disclosure, if present on the page. */
export interface SyntheticDisclosure {
  disclosed: boolean;
  /** Which text/structure matched, for transparent evidence. */
  matchedSignal?: string;
  /** Whether the creator self-disclosed or YouTube auto-applied it, if known. */
  source?: 'creator' | 'auto' | 'unknown';
}

/**
 * Everything the engine needs about one video. The content script fills as much as
 * it can; every field except `videoId` is optional so detection degrades gracefully
 * when YouTube changes its DOM or hides a value.
 */
export interface VideoData {
  videoId: string;
  title?: string | null;
  channel: ChannelRef;
  subscriberCount?: number | null;
  viewCount?: number | null;
  likeCount?: number | null;
  /** Raw "3 days ago" / "Jun 1, 2026" string as shown on the page. */
  uploadDateText?: string | null;
  /** ISO upload date when we can resolve it (e.g. from embedded player data). */
  uploadDate?: string | null;
  description?: string | null;
  syntheticDisclosure?: SyntheticDisclosure;
  /**
   * Recent uploads-per-day estimate. Requires an extra fetch of the channel's
   * videos feed, so it is null unless the (opt-in) network signal populated it.
   */
  uploadsPerDay?: number | null;
}

/** Per-axis score thresholds that map a 0..1 score to a {@link Level}. */
export interface AxisThresholds {
  /** Score at/above which we show a subtle badge. */
  badge: number;
  /** Score at/above which we show a prominent warning. */
  warn: number;
}

export interface Thresholds {
  ai: AxisThresholds;
  mill: AxisThresholds;
}

/**
 * Configuration passed into {@link analyze}. Built by the content script from user
 * settings + bundled data, then handed to the pure engine. Keeping it an explicit
 * argument (rather than a global) is what keeps the engine pure and testable.
 */
export interface AnalysisConfig {
  thresholds: Thresholds;
  /** Per-signal enable flags keyed by signal id. Missing = enabled. */
  enabledSignals: Record<string, boolean>;
  /** Optional per-signal weight overrides keyed by signal id. */
  weightOverrides?: Record<string, number>;
  /** Channels the user has chosen to never flag. */
  userAllowlist: ChannelRef[];
  /** Channels the user has explicitly flagged. */
  userBlocklist: UserBlockEntry[];
  /** Bundled list of channels community-curated as predominantly AI-generated. */
  aiChannelList: ChannelListEntry[];
  /** Bundled list of channels community-curated as content mills. */
  millChannelList: ChannelListEntry[];
}

/** What a single signal module produces when it fires. */
export interface SignalResult {
  id: string;
  name: string;
  category: SignalCategory;
  tier: ConfidenceTier;
  /** Signal's own 0..1 confidence that its condition is present. */
  value: number;
  /** Effective weight applied (after overrides). */
  weight: number;
  /** Human-readable, contestable explanation shown in the UI. */
  evidence: string;
}

/** The contract every signal module implements. Pure function of (data, config). */
export interface SignalModule {
  id: string;
  name: string;
  category: SignalCategory;
  tier: ConfidenceTier;
  defaultWeight: number;
  /** Returns a result when applicable, or `null` when the signal does not fire. */
  evaluate(data: VideoData, config: AnalysisConfig): SignalResult | null;
}

/** Per-axis outcome within a {@link DetectionResult}. */
export interface AxisResult {
  score: number;
  confidence: Confidence;
  level: Level;
}

/** The final, UI-ready verdict for a video. */
export interface DetectionResult {
  videoId: string;
  ai: AxisResult;
  mill: AxisResult;
  /** All firing signals, sorted by contribution (descending). */
  contributors: SignalResult[];
  /** True when the channel is user-allowlisted; everything is suppressed. */
  suppressed: boolean;
  /** True when a score is driven by an explicit user blocklist entry. */
  userFlagged: boolean;
}
