import { getSettings, setSettings, updateSettings } from '../lib/storage';
import { defaultSettings, type Settings } from '../lib/settings';
import { ALL_SIGNALS } from '../core/signals';
import { LIST_SOURCES, LIST_VERSIONS } from '../data';
import { normalizeHandle } from '../core/channel-match';
import type { Axis, ChannelRef, UserBlockEntry } from '../core/types';

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

let settings: Settings = defaultSettings();

/** Parse free text into a channel reference (UC… id or @handle). */
function parseChannelInput(raw: string): ChannelRef | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^UC[A-Za-z0-9_-]{22}$/.test(value)) return { channelId: value };
  const handle = normalizeHandle(value);
  return handle ? { handle: `@${handle}` } : null;
}

function channelLabel(ref: ChannelRef): string {
  return ref.handle ?? ref.channelId ?? ref.name ?? 'unknown';
}

async function persist(patch: Partial<Settings>): Promise<void> {
  settings = await updateSettings(patch);
}

function renderGeneral(): void {
  $<HTMLInputElement>('enabled').checked = settings.enabled;
  $<HTMLInputElement>('showWarning').checked = settings.showWarning;
  $<HTMLInputElement>('showBadge').checked = settings.showBadge;
  $<HTMLInputElement>('enableNetworkSignals').checked = settings.enableNetworkSignals;
}

function thresholdSlider(axis: Axis, kind: 'badge' | 'warn'): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'threshold';
  const value = settings.thresholds[axis][kind];
  const label = document.createElement('label');
  const name = document.createElement('span');
  name.textContent = `${axis.toUpperCase()} ${kind} threshold`;
  const out = document.createElement('span');
  out.textContent = value.toFixed(2);
  label.append(name, out);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = '0';
  input.max = '1';
  input.step = '0.05';
  input.value = String(value);
  input.addEventListener('input', () => {
    out.textContent = Number(input.value).toFixed(2);
  });
  input.addEventListener('change', () => {
    const next = structuredClone(settings.thresholds);
    next[axis][kind] = Number(input.value);
    void persist({ thresholds: next });
  });

  wrap.append(label, input);
  return wrap;
}

function renderThresholds(): void {
  const container = $('thresholds');
  container.replaceChildren(
    thresholdSlider('ai', 'badge'),
    thresholdSlider('ai', 'warn'),
    thresholdSlider('mill', 'badge'),
    thresholdSlider('mill', 'warn'),
  );
}

function renderSignals(): void {
  const container = $('signals');
  container.replaceChildren(
    ...ALL_SIGNALS.map((signal) => {
      const row = document.createElement('div');
      row.className = 'signal';

      const meta = document.createElement('div');
      meta.className = 'meta';
      const title = document.createElement('span');
      title.textContent = signal.name;
      const tags = document.createElement('span');
      const cat = document.createElement('span');
      cat.className = 'tag';
      cat.textContent = signal.category;
      const tier = document.createElement('span');
      tier.className = 'tag';
      tier.textContent = signal.tier;
      tags.append(cat, tier);
      meta.append(title, tags);

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = settings.enabledSignals[signal.id] !== false;
      checkbox.addEventListener('change', () => {
        void persist({
          enabledSignals: { ...settings.enabledSignals, [signal.id]: checkbox.checked },
        });
      });

      row.append(meta, checkbox);
      return row;
    }),
  );
}

function renderAllowlist(): void {
  const ul = $('allowlist');
  ul.replaceChildren(
    ...settings.allowlist.map((ref) => listItem(channelLabel(ref), () => void removeAllow(ref))),
  );
}

function renderBlocklist(): void {
  const ul = $('blocklist');
  ul.replaceChildren(
    ...settings.blocklist.map((entry) =>
      listItem(`${channelLabel(entry)} (${entry.axis})`, () => void removeBlock(entry)),
    ),
  );
}

function listItem(text: string, onRemove: () => void): HTMLLIElement {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = text;
  const btn = document.createElement('button');
  btn.className = 'remove';
  btn.textContent = '×';
  btn.title = 'Remove';
  btn.addEventListener('click', onRemove);
  li.append(span, btn);
  return li;
}

function sameRef(a: ChannelRef, b: ChannelRef): boolean {
  return (
    (a.channelId != null && a.channelId === b.channelId) ||
    (a.handle != null && a.handle === b.handle) ||
    (a.name != null && a.name === b.name)
  );
}

async function removeAllow(ref: ChannelRef): Promise<void> {
  await persist({ allowlist: settings.allowlist.filter((c) => !sameRef(c, ref)) });
  renderAllowlist();
}

async function removeBlock(entry: UserBlockEntry): Promise<void> {
  await persist({ blocklist: settings.blocklist.filter((c) => !sameRef(c, entry)) });
  renderBlocklist();
}

function renderListInfo(): void {
  $('list-info').textContent =
    `AI list v${LIST_VERSIONS.ai} (${LIST_SOURCES.ai}); ` +
    `mill list v${LIST_VERSIONS.mill} (${LIST_SOURCES.mill}).`;
}

function wireStaticControls(): void {
  $<HTMLInputElement>('enabled').addEventListener('change', (e) => {
    void persist({ enabled: (e.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('showWarning').addEventListener('change', (e) => {
    void persist({ showWarning: (e.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('showBadge').addEventListener('change', (e) => {
    void persist({ showBadge: (e.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('enableNetworkSignals').addEventListener('change', (e) => {
    void persist({ enableNetworkSignals: (e.target as HTMLInputElement).checked });
  });

  $('allow-add').addEventListener('click', () => {
    const input = $<HTMLInputElement>('allow-input');
    const ref = parseChannelInput(input.value);
    if (!ref) return;
    void (async () => {
      await persist({ allowlist: [...settings.allowlist, ref] });
      input.value = '';
      renderAllowlist();
    })();
  });

  $('block-add').addEventListener('click', () => {
    const input = $<HTMLInputElement>('block-input');
    const ref = parseChannelInput(input.value);
    if (!ref) return;
    void (async () => {
      const entry: UserBlockEntry = { ...ref, axis: 'both' };
      await persist({ blocklist: [...settings.blocklist, entry] });
      input.value = '';
      renderBlocklist();
    })();
  });

  $('reset').addEventListener('click', () => {
    void (async () => {
      settings = defaultSettings();
      await setSettings(settings);
      renderAll();
    })();
  });
}

function renderAll(): void {
  renderGeneral();
  renderThresholds();
  renderSignals();
  renderAllowlist();
  renderBlocklist();
  renderListInfo();
}

async function init(): Promise<void> {
  settings = await getSettings();
  wireStaticControls();
  renderAll();
}

void init();
