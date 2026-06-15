import type { ChannelRef } from './types';

/** Normalize a handle to a lowercase, leading-`@`-stripped form for comparison. */
export function normalizeHandle(handle?: string | null): string | null {
  if (!handle) return null;
  const trimmed = handle.trim().toLowerCase();
  if (!trimmed) return null;
  return trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
}

/** Normalize a display name (lowercase, collapse whitespace). */
function normalizeName(name?: string | null): string | null {
  if (!name) return null;
  const n = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return n || null;
}

/**
 * Decide whether two channel references point at the same channel.
 *
 * Matching is ordered by identifier reliability: an immutable channel id is
 * authoritative; a handle is strong; a display name is a weak last resort and is
 * only used when neither side exposes an id or handle (so a renamed channel that
 * reuses a common name can't cause a false match against an id-keyed entry).
 */
export function channelMatches(a: ChannelRef, b: ChannelRef): boolean {
  if (a.channelId && b.channelId) {
    return a.channelId === b.channelId;
  }

  const ha = normalizeHandle(a.handle);
  const hb = normalizeHandle(b.handle);
  if (ha && hb) {
    return ha === hb;
  }

  // Fall back to name only when no stronger identifier is available on either side.
  const idOrHandlePresent = a.channelId || b.channelId || ha || hb;
  if (!idOrHandlePresent) {
    const na = normalizeName(a.name);
    const nb = normalizeName(b.name);
    return !!na && na === nb;
  }

  return false;
}

/** Return the first list entry that matches `ref`, or `undefined`. */
export function findChannel<T extends ChannelRef>(
  ref: ChannelRef,
  list: readonly T[],
): T | undefined {
  return list.find((entry) => channelMatches(ref, entry));
}
