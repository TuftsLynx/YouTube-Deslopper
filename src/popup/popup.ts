import browser from '../lib/browser';
import {
  allowlistChannel,
  blocklistChannel,
  clearChannelOverride,
  getSettings,
  updateSettings,
} from '../lib/storage';
import { fetchDetectionForTab, type TabDetection } from '../lib/messaging';
import { channelMatches } from '../core/channel-match';
import type { AxisResult, ChannelRef } from '../core/types';
import type { Settings } from '../lib/settings';

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function mutedMessage(text: string): HTMLElement {
  return el('p', 'muted', text);
}

function axisPill(label: string, axis: AxisResult): HTMLElement {
  const cls = axis.level === 'warn' ? 'warn' : axis.level === 'badge' ? 'badge' : '';
  return el(
    'span',
    `pill ${cls}`,
    `${label} ${Math.round(axis.score * 100)}% · ${axis.confidence}`,
  );
}

// Build status content as DOM nodes (never innerHTML) — evidence/labels are
// page-derived text, so this keeps the popup XSS-safe and AMO-clean.
function renderStatus(detection: TabDetection | null): void {
  const status = $('status');
  status.replaceChildren();

  if (!detection) {
    status.append(mutedMessage('Open a YouTube video to see detection results.'));
    return;
  }

  const { result } = detection;
  if (result.suppressed) {
    status.append(mutedMessage('This channel is on your trusted list.'));
    return;
  }

  const flagged = result.ai.level !== 'none' || result.mill.level !== 'none';
  if (!flagged) {
    status.append(mutedMessage('No AI or content-mill signals detected. 👍'));
    return;
  }

  const scores = el('div', 'scores');
  if (result.ai.level !== 'none') scores.append(axisPill('AI', result.ai));
  if (result.mill.level !== 'none') scores.append(axisPill('Mill', result.mill));

  const reasons = el('ul', 'reasons');
  for (const contributor of result.contributors.slice(0, 5)) {
    reasons.append(el('li', undefined, contributor.evidence));
  }

  status.append(scores, reasons);
}

function channelLabel(channel: ChannelRef): string {
  return channel.name ?? channel.handle ?? channel.channelId ?? 'this channel';
}

function isOverridden(settings: Settings, channel: ChannelRef): 'allow' | 'block' | null {
  if (settings.allowlist.some((c) => channelMatches(c, channel))) return 'allow';
  if (settings.blocklist.some((c) => channelMatches(c, channel))) return 'block';
  return null;
}

function renderChannelActions(settings: Settings, detection: TabDetection | null): void {
  const card = $('channel-actions');
  if (!detection) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');

  const channel = detection.channel;
  $('channel-name').textContent = channelLabel(channel);

  const override = isOverridden(settings, channel);
  $('clear').classList.toggle('hidden', override === null);

  $('allow').onclick = async () => {
    await allowlistChannel(channel);
    await refresh();
  };
  $('block').onclick = async () => {
    await blocklistChannel(channel, 'both');
    await refresh();
  };
  $('clear').onclick = async () => {
    await clearChannelOverride(channel);
    await refresh();
  };
}

async function getActiveTabId(): Promise<number | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab?.id ?? null;
}

async function refresh(): Promise<void> {
  const settings = await getSettings();

  $<HTMLInputElement>('enabled').checked = settings.enabled;
  $<HTMLInputElement>('showWarning').checked = settings.showWarning;
  $<HTMLInputElement>('showBadge').checked = settings.showBadge;

  const tabId = await getActiveTabId();
  const detection = tabId != null ? await fetchDetectionForTab(tabId) : null;

  renderStatus(detection);
  renderChannelActions(settings, detection);
}

function wireToggles(): void {
  $<HTMLInputElement>('enabled').addEventListener('change', (e) => {
    void updateSettings({ enabled: (e.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('showWarning').addEventListener('change', (e) => {
    void updateSettings({ showWarning: (e.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('showBadge').addEventListener('change', (e) => {
    void updateSettings({ showBadge: (e.target as HTMLInputElement).checked });
  });
  $('open-options').addEventListener('click', () => {
    void browser.runtime.openOptionsPage();
  });
}

wireToggles();
void refresh();
