import overlayCss from './overlay.css?inline';
import type { ChannelRef, DetectionResult } from '../core/types';

/**
 * In-page overlay UI. Rendered inside a Shadow DOM so YouTube's styles can't affect
 * it and ours can't leak out. Everything is built with textContent (never innerHTML)
 * because evidence strings contain page-derived text.
 */

const HOST_ID = 'youtube-deslopper-overlay';

export interface OverlayHandlers {
  onAllowlist: (channel: ChannelRef) => void;
  onBlocklist: (channel: ChannelRef) => void;
  onDismiss: () => void;
}

interface OverlayOptions {
  showWarning: boolean;
  showBadge: boolean;
}

function ensureHost(): ShadowRoot | null {
  let host = document.getElementById(HOST_ID);
  if (host?.shadowRoot) {
    if (!host.isConnected) host.remove();
    else return host.shadowRoot;
  }

  host = document.createElement('div');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = overlayCss;
  shadow.appendChild(style);

  const anchor =
    document.querySelector('ytd-watch-metadata #description') ??
    document.querySelector('ytd-watch-metadata');

  if (anchor?.parentElement) {
    anchor.parentElement.insertBefore(host, anchor);
  } else {
    // Fallback: float in the corner if the metadata block isn't present.
    document.body.appendChild(host);
  }
  return shadow;
}

export function removeOverlay(): void {
  document.getElementById(HOST_ID)?.remove();
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'deslop-btn';
  btn.type = 'button';
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

function pill(label: string, confidence: string): HTMLElement {
  const el = document.createElement('span');
  el.className = 'deslop-pill';
  el.dataset.conf = confidence;
  el.textContent = label;
  return el;
}

function summarize(result: DetectionResult): {
  icon: string;
  text: string;
  level: 'warn' | 'badge';
} {
  const level: 'warn' | 'badge' =
    result.ai.level === 'warn' || result.mill.level === 'warn' ? 'warn' : 'badge';
  const labels: string[] = [];
  if (result.ai.level !== 'none') labels.push('AI-generated/altered');
  if (result.mill.level !== 'none') labels.push('content-mill');
  const verb = level === 'warn' ? 'Likely' : 'Possible';
  return {
    icon: level === 'warn' ? '⚠️' : 'ℹ️',
    text: `${verb} ${labels.join(' & ')} signals`,
    level,
  };
}

/**
 * Render (or update) the overlay for a result. Returns without rendering when the
 * result is suppressed/clean or when the relevant display toggle is off.
 */
export function renderOverlay(
  result: DetectionResult,
  channel: ChannelRef,
  handlers: OverlayHandlers,
  options: OverlayOptions,
): void {
  const hasVerdict = result.ai.level !== 'none' || result.mill.level !== 'none';
  if (result.suppressed || !hasVerdict) {
    removeOverlay();
    return;
  }
  const { icon, text, level } = summarize(result);
  if (level === 'warn' && !options.showWarning) {
    removeOverlay();
    return;
  }
  if (level === 'badge' && !options.showBadge) {
    removeOverlay();
    return;
  }

  const shadow = ensureHost();
  if (!shadow) return;

  // Clear previous card (keep the <style>).
  shadow.querySelector('.deslop-card')?.remove();

  const card = document.createElement('div');
  card.className = 'deslop-card';
  card.dataset.level = level;

  const header = document.createElement('div');
  header.className = 'deslop-header';
  const iconEl = document.createElement('span');
  iconEl.className = 'deslop-icon';
  iconEl.textContent = icon;
  const titleEl = document.createElement('span');
  titleEl.textContent = text;
  header.append(iconEl, titleEl);

  const badges = document.createElement('div');
  badges.className = 'deslop-badges';
  if (result.ai.level !== 'none') {
    badges.append(
      pill(
        `AI ${Math.round(result.ai.score * 100)}% · ${result.ai.confidence}`,
        result.ai.confidence,
      ),
    );
  }
  if (result.mill.level !== 'none') {
    badges.append(
      pill(
        `Mill ${Math.round(result.mill.score * 100)}% · ${result.mill.confidence}`,
        result.mill.confidence,
      ),
    );
  }

  const reasons = document.createElement('ul');
  reasons.className = 'deslop-reasons';
  for (const contributor of result.contributors) {
    const li = document.createElement('li');
    li.textContent = contributor.evidence;
    reasons.append(li);
  }

  const actions = document.createElement('div');
  actions.className = 'deslop-actions';
  actions.append(
    button('Why?', () => card.classList.toggle('is-open')),
    button('Trust this channel', () => handlers.onAllowlist(channel)),
    button('Flag this channel', () => handlers.onBlocklist(channel)),
    button('Dismiss', () => {
      removeOverlay();
      handlers.onDismiss();
    }),
  );

  const disclaimer = document.createElement('div');
  disclaimer.className = 'deslop-disclaimer';
  disclaimer.textContent = 'Signals are advisory and may be wrong. Not affiliated with YouTube.';

  card.append(header, badges, reasons, actions, disclaimer);
  shadow.append(card);
}
