import { describe, it, expect } from 'vitest';
import { channelMatches, normalizeHandle, findChannel } from '../../src/core/channel-match';

describe('normalizeHandle', () => {
  it('lowercases and strips a leading @', () => {
    expect(normalizeHandle('@Foo')).toBe('foo');
    expect(normalizeHandle('Foo')).toBe('foo');
    expect(normalizeHandle('  ')).toBeNull();
    expect(normalizeHandle(null)).toBeNull();
  });
});

describe('channelMatches', () => {
  it('matches on immutable channelId first', () => {
    expect(channelMatches({ channelId: 'UC1' }, { channelId: 'UC1', name: 'X' })).toBe(true);
    expect(channelMatches({ channelId: 'UC1' }, { channelId: 'UC2' })).toBe(false);
  });

  it('matches on handle when ids are absent', () => {
    expect(channelMatches({ handle: '@bar' }, { handle: 'BAR' })).toBe(true);
  });

  it('does not use name when one side has a stronger id/handle', () => {
    // a has only a name; b has an id. Must not match on name alone.
    expect(channelMatches({ name: 'News' }, { channelId: 'UC9', name: 'News' })).toBe(false);
  });

  it('falls back to name only when neither side has id/handle', () => {
    expect(channelMatches({ name: 'Cool Channel' }, { name: 'cool channel' })).toBe(true);
  });
});

describe('findChannel', () => {
  it('returns the matching entry', () => {
    const list = [{ channelId: 'UCa' }, { handle: '@b' }];
    expect(findChannel({ handle: '@B' }, list)).toEqual({ handle: '@b' });
    expect(findChannel({ channelId: 'UCz' }, list)).toBeUndefined();
  });
});
