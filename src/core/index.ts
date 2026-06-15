import type {
  AnalysisConfig,
  DetectionResult,
  SignalResult,
  UserBlockEntry,
  VideoData,
} from './types';
import { ALL_SIGNALS } from './signals';
import { findChannel } from './channel-match';
import { axisResult, contribution, levelFor } from './scoring';

/** Build the user-tier SignalResult(s) implied by a blocklist entry. */
function userBlockResults(entry: UserBlockEntry): SignalResult[] {
  const axes = entry.axis === 'both' ? (['ai', 'mill'] as const) : [entry.axis];
  return axes.map((axis) => ({
    id: 'user-blocklist-override',
    name: 'User-flagged channel',
    category: axis,
    tier: 'user' as const,
    value: 1,
    weight: 1,
    evidence: 'You added this channel to your blocklist.',
  }));
}

/**
 * Run the full detection pipeline for one video. Pure function: same inputs always
 * produce the same {@link DetectionResult}, with no side effects.
 *
 * Order of operations:
 *  1. Allowlist gate — if the user trusts this channel, suppress everything.
 *  2. Run every enabled signal module.
 *  3. Blocklist override — fold in user-tier results for explicitly flagged channels.
 *  4. Combine per axis (noisy-OR) into scores, confidence, and presentation level.
 */
export function analyze(data: VideoData, config: AnalysisConfig): DetectionResult {
  // 1. Allowlist gate (hard suppressor — cannot be outvoted).
  if (findChannel(data.channel, config.userAllowlist)) {
    return {
      videoId: data.videoId,
      ai: { score: 0, confidence: 'high', level: 'none' },
      mill: { score: 0, confidence: 'high', level: 'none' },
      contributors: [],
      suppressed: true,
      userFlagged: false,
    };
  }

  // 2. Heuristic signals.
  const results: SignalResult[] = [];
  for (const signal of ALL_SIGNALS) {
    if (config.enabledSignals[signal.id] === false) continue;
    try {
      const result = signal.evaluate(data, config);
      if (result) results.push(result);
    } catch {
      // A misbehaving signal must never break detection for the others.
    }
  }

  // 3. User blocklist override.
  const blockEntry = config.userBlocklist.find((e) => findChannel(data.channel, [e]));
  let userFlagged = false;
  if (blockEntry) {
    userFlagged = true;
    results.push(...userBlockResults(blockEntry));
  }

  // 4. Combine.
  const ai = axisResult(results, 'ai', config.thresholds.ai);
  const mill = axisResult(results, 'mill', config.thresholds.mill);

  const contributors = [...results].sort((a, b) => contribution(b) - contribution(a));

  return {
    videoId: data.videoId,
    ai,
    mill,
    contributors,
    suppressed: false,
    userFlagged,
  };
}

/** Convenience: does this result warrant showing anything at all? */
export function hasVerdict(result: DetectionResult): boolean {
  return result.ai.level !== 'none' || result.mill.level !== 'none';
}

export { levelFor };
export * from './types';
