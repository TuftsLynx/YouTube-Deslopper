import { analyze } from '../core';
import type { ChannelRef, DetectionResult } from '../core/types';
import { extractVideoData, getVideoId, isWatchPage } from './youtube-dom';
import { removeOverlay, renderOverlay, type OverlayHandlers } from './overlay';
import { buildAnalysisConfig, type Settings } from '../lib/settings';
import { allowlistChannel, blocklistChannel, getSettings, onSettingsChanged } from '../lib/storage';
import { reportDetection } from '../lib/messaging';

/**
 * Content script entry point.
 *
 * YouTube is a single-page app: the script's top-level code runs once on hard load,
 * so detection is re-run on YouTube's custom navigation events plus a debounced
 * MutationObserver fallback (events can fire before the metadata is in the DOM).
 */

const OVERLAY_HOST_ID = 'youtube-deslopper-overlay';
const DEBOUNCE_MS = 400;

let settings: Settings | null = null;
let lastVideoId: string | null = null;

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

const handlers: OverlayHandlers = {
  onAllowlist: (channel: ChannelRef) => {
    void allowlistChannel(channel);
  },
  onBlocklist: (channel: ChannelRef) => {
    void blocklistChannel(channel, 'both');
  },
  onDismiss: () => {
    /* Overlay already removed; it will reappear on the next navigation. */
  },
};

function clearForNonVideo(): void {
  removeOverlay();
  void reportDetection(null);
  lastVideoId = null;
}

function runDetection(): void {
  if (!settings) return;

  if (!settings.enabled || !isWatchPage()) {
    clearForNonVideo();
    return;
  }

  const data = extractVideoData();
  if (!data) {
    clearForNonVideo();
    return;
  }

  let result: DetectionResult;
  try {
    result = analyze(data, buildAnalysisConfig(settings));
  } catch {
    return; // never let a detection error surface to the page
  }

  lastVideoId = data.videoId;
  renderOverlay(result, data.channel, handlers, {
    showWarning: settings.showWarning,
    showBadge: settings.showBadge,
  });
  void reportDetection({
    result,
    channel: data.channel,
    title: data.title ?? null,
    videoId: data.videoId,
  });
}

const debouncedRun = debounce(runDetection, DEBOUNCE_MS);

function attachNavigationListeners(): void {
  // YouTube's SPA navigation events (see research). Listening on document covers
  // both link clicks and autoplay-next.
  for (const evt of ['yt-navigate-finish', 'yt-page-data-updated', 'yt-player-updated']) {
    document.addEventListener(evt, () => debouncedRun());
  }

  // History fallback in case the custom events are renamed in a future redesign.
  window.addEventListener('popstate', () => debouncedRun());

  // MutationObserver safety net for late-hydrated metadata. Ignores our own overlay
  // mutations to avoid a feedback loop, and only re-runs when the video id changes
  // or the overlay is missing on a watch page.
  const target = document.querySelector('ytd-page-manager') ?? document.body;
  const observer = new MutationObserver((mutations) => {
    const fromSelf = mutations.every((m) => {
      const node = m.target as Element;
      return node.closest?.(`#${OVERLAY_HOST_ID}`) != null;
    });
    if (fromSelf) return;

    if (!isWatchPage()) return;
    const idChanged = getVideoId() !== lastVideoId;
    const overlayMissing = !document.getElementById(OVERLAY_HOST_ID);
    if (idChanged || overlayMissing) debouncedRun();
  });
  observer.observe(target, { childList: true, subtree: true });

  // Pause the observer while the tab is hidden to save CPU.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) observer.disconnect();
    else observer.observe(target, { childList: true, subtree: true });
  });
}

async function init(): Promise<void> {
  settings = await getSettings();
  onSettingsChanged((next) => {
    settings = next;
    runDetection();
  });
  attachNavigationListeners();
  runDetection();
}

void init();
