import browser from '../lib/browser';
import { ensureDefaults } from '../lib/storage';
import type { RuntimeMessage, TabDetection } from '../lib/messaging';

/**
 * Background event handler.
 *
 * In Chrome this runs as an MV3 service worker; in Firefox as a non-persistent event
 * page. Either way it can be torn down when idle, so it holds no durable state in
 * module scope — the per-tab cache below is a best-effort convenience that the content
 * script repopulates on every navigation.
 */

const WARN_COLOR = '#d93025';
const BADGE_COLOR = '#f9ab00';

// Best-effort, in-memory cache of the latest detection per tab (lost on SW restart).
const detectionByTab = new Map<number, TabDetection | null>();

browser.runtime.onInstalled.addListener(() => {
  void ensureDefaults();
});

async function updateBadge(tabId: number, payload: TabDetection | null): Promise<void> {
  let text = '';
  let color = BADGE_COLOR;

  const result = payload?.result;
  if (result && !result.suppressed) {
    const warn = result.ai.level === 'warn' || result.mill.level === 'warn';
    const badge = result.ai.level === 'badge' || result.mill.level === 'badge';
    if (warn) {
      text = '!';
      color = WARN_COLOR;
    } else if (badge) {
      text = '•';
      color = BADGE_COLOR;
    }
  }

  try {
    await browser.action.setBadgeText({ text, tabId });
    if (text) {
      await browser.action.setBadgeBackgroundColor({ color, tabId });
    }
  } catch {
    // setBadge* can fail if the tab closed mid-update; ignore.
  }
}

browser.runtime.onMessage.addListener((message: unknown, sender: { tab?: { id?: number } }) => {
  const msg = message as RuntimeMessage;
  switch (msg.type) {
    case 'detection-result': {
      const tabId = sender.tab?.id;
      if (typeof tabId === 'number') {
        detectionByTab.set(tabId, msg.payload);
        void updateBadge(tabId, msg.payload);
      }
      return undefined;
    }
    case 'get-result': {
      return Promise.resolve(detectionByTab.get(msg.tabId) ?? null);
    }
    default:
      return undefined;
  }
});

browser.tabs.onRemoved.addListener((tabId) => {
  detectionByTab.delete(tabId);
});
