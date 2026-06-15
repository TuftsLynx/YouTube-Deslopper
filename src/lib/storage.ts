import browser from './browser';
import { SETTINGS_KEY, defaultSettings, normalizeSettings, type Settings } from './settings';
import type { ChannelRef, UserBlockEntry } from '../core/types';
import { channelMatches } from '../core/channel-match';

/** Load persisted settings, normalized against the current defaults. */
export async function getSettings(): Promise<Settings> {
  const stored = (await browser.storage.local.get(SETTINGS_KEY)) as {
    [SETTINGS_KEY]?: Partial<Settings>;
  };
  return normalizeSettings(stored[SETTINGS_KEY]);
}

/** Persist a partial update, merged onto the current settings. */
export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = normalizeSettings({ ...current, ...patch });
  await browser.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

/** Replace settings wholesale (used by the options page reset). */
export async function setSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [SETTINGS_KEY]: settings });
}

/** Ensure defaults exist on first install. */
export async function ensureDefaults(): Promise<void> {
  const stored = await browser.storage.local.get(SETTINGS_KEY);
  if (!(SETTINGS_KEY in stored)) {
    await setSettings(defaultSettings());
  }
}

/** Add a channel to the allowlist (idempotent), removing any blocklist entry for it. */
export async function allowlistChannel(channel: ChannelRef): Promise<Settings> {
  const current = await getSettings();
  const allowlist = current.allowlist.filter((c) => !channelMatches(c, channel));
  allowlist.push(channel);
  const blocklist = current.blocklist.filter((c) => !channelMatches(c, channel));
  return updateSettings({ allowlist, blocklist });
}

/** Add a channel to the blocklist for an axis (idempotent), clearing any allowlist entry. */
export async function blocklistChannel(
  channel: ChannelRef,
  axis: UserBlockEntry['axis'] = 'both',
): Promise<Settings> {
  const current = await getSettings();
  const blocklist = current.blocklist.filter((c) => !channelMatches(c, channel));
  blocklist.push({ ...channel, axis });
  const allowlist = current.allowlist.filter((c) => !channelMatches(c, channel));
  return updateSettings({ allowlist, blocklist });
}

/** Remove a channel from both lists. */
export async function clearChannelOverride(channel: ChannelRef): Promise<Settings> {
  const current = await getSettings();
  return updateSettings({
    allowlist: current.allowlist.filter((c) => !channelMatches(c, channel)),
    blocklist: current.blocklist.filter((c) => !channelMatches(c, channel)),
  });
}

/** Subscribe to settings changes (fires whenever any code updates them). */
export function onSettingsChanged(callback: (settings: Settings) => void): () => void {
  const listener = (
    changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
    areaName: string,
  ): void => {
    if (areaName === 'local' && SETTINGS_KEY in changes) {
      callback(normalizeSettings(changes[SETTINGS_KEY]?.newValue as Partial<Settings>));
    }
  };
  browser.storage.onChanged.addListener(listener);
  return () => {
    browser.storage.onChanged.removeListener(listener);
  };
}
