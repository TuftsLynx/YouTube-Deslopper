import { describe, it, expect } from 'vitest';
import { analyze, hasVerdict } from '../src/core';
import { makeConfig, makeVideo } from './helpers';

describe('analyze — gates', () => {
  it('suppresses everything for an allowlisted channel', () => {
    const video = makeVideo({
      syntheticDisclosure: { disclosed: true, source: 'creator' },
      channel: { channelId: 'UCallow0000000000000000' },
    });
    const config = makeConfig({ userAllowlist: [{ channelId: 'UCallow0000000000000000' }] });
    const result = analyze(video, config);

    expect(result.suppressed).toBe(true);
    expect(result.ai.level).toBe('none');
    expect(hasVerdict(result)).toBe(false);
  });

  it('forces a warning for a user-blocklisted channel', () => {
    const video = makeVideo({ channel: { channelId: 'UCblock0000000000000000' } });
    const config = makeConfig({
      userBlocklist: [{ channelId: 'UCblock0000000000000000', axis: 'mill' }],
    });
    const result = analyze(video, config);

    expect(result.userFlagged).toBe(true);
    expect(result.mill.score).toBe(1);
    expect(result.mill.level).toBe('warn');
    expect(result.mill.confidence).toBe('high');
  });
});

describe('analyze — signals', () => {
  it('flags AI on the synthetic-content disclosure', () => {
    const video = makeVideo({
      syntheticDisclosure: {
        disclosed: true,
        source: 'creator',
        matchedSignal: 'altered or synthetic content',
      },
    });
    const result = analyze(video, makeConfig());

    expect(result.ai.confidence).toBe('high');
    expect(result.ai.level).toBe('warn');
    expect(result.contributors[0]?.id).toBe('yt-synthetic-disclosure');
  });

  it('flags via the bundled AI channel list (keyed on channelId)', () => {
    const video = makeVideo({
      channel: { channelId: 'UCslop00000000000000000', handle: '@slopfactory' },
    });
    const config = makeConfig({
      aiChannelList: [
        { channelId: 'UCslop00000000000000000', note: 'reported as fully AI-generated' },
      ],
    });
    const result = analyze(video, config);

    expect(result.ai.level).not.toBe('none');
    expect(result.ai.confidence).toBe('high');
    expect(result.contributors.some((c) => c.id === 'bundled-ai-channel-blocklist')).toBe(true);
  });

  it('keeps inferential-only titles below the warning tier', () => {
    const video = makeVideo({
      title: 'TOP 10 FACTS You WONT BELIEVE!!! 😱😱😱',
      description: 'check out bit.ly/x and amzn.to/y and bit.ly/z and tinyurl.com/w',
      viewCount: null,
      likeCount: null,
    });
    const result = analyze(video, makeConfig());

    // Soft heuristics may raise a badge but must never reach a prominent warning alone.
    expect(result.ai.level).not.toBe('warn');
    expect(result.mill.level).not.toBe('warn');
  });

  it('returns a clean result for an ordinary video', () => {
    const result = analyze(makeVideo(), makeConfig());
    expect(hasVerdict(result)).toBe(false);
    expect(result.contributors).toHaveLength(0);
  });

  it('respects disabled signals', () => {
    const video = makeVideo({
      syntheticDisclosure: { disclosed: true, source: 'creator' },
    });
    const config = makeConfig({ enabledSignals: { 'yt-synthetic-disclosure': false } });
    const result = analyze(video, config);
    expect(result.contributors.some((c) => c.id === 'yt-synthetic-disclosure')).toBe(false);
  });
});
