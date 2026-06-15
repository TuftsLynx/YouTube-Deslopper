import { describe, it, expect } from 'vitest';
import {
  combineAxis,
  confidenceFor,
  contribution,
  INFERENTIAL_CEILING,
  levelFor,
} from '../src/core/scoring';
import type { SignalResult } from '../src/core/types';

function result(
  partial: Partial<SignalResult> & Pick<SignalResult, 'tier' | 'value' | 'weight'>,
): SignalResult {
  return {
    id: partial.id ?? 'sig',
    name: partial.name ?? 'Signal',
    category: partial.category ?? 'ai',
    tier: partial.tier,
    value: partial.value,
    weight: partial.weight,
    evidence: partial.evidence ?? '',
  };
}

describe('contribution', () => {
  it('is value * weight, clamped to 0..1', () => {
    expect(contribution(result({ tier: 'inferential', value: 0.5, weight: 0.5 }))).toBeCloseTo(
      0.25,
    );
    expect(contribution(result({ tier: 'inferential', value: 2, weight: 2 }))).toBe(1);
  });
});

describe('combineAxis (noisy-OR)', () => {
  it('returns 0 with no relevant signals', () => {
    expect(combineAxis([], 'ai')).toBe(0);
  });

  it('accumulates multiple independent signals above any single one', () => {
    const sigs = [
      result({ tier: 'curated', category: 'ai', value: 1, weight: 0.5 }),
      result({ tier: 'curated', category: 'ai', value: 1, weight: 0.5 }),
    ];
    // 1 - (0.5 * 0.5) = 0.75
    expect(combineAxis(sigs, 'ai')).toBeCloseTo(0.75);
  });

  it('includes "both" signals in each axis', () => {
    const sigs = [result({ tier: 'curated', category: 'both', value: 1, weight: 0.6 })];
    expect(combineAxis(sigs, 'ai')).toBeCloseTo(0.6);
    expect(combineAxis(sigs, 'mill')).toBeCloseTo(0.6);
  });

  it('caps inferential-only scores at the ceiling', () => {
    const sigs = [
      result({ tier: 'inferential', category: 'ai', value: 1, weight: 0.9 }),
      result({ tier: 'inferential', category: 'ai', value: 1, weight: 0.9 }),
    ];
    // Raw noisy-OR would be 0.99, but no trustworthy signal -> ceiling.
    expect(combineAxis(sigs, 'ai')).toBe(INFERENTIAL_CEILING);
  });

  it('does NOT cap when a high-tier signal is present', () => {
    const sigs = [
      result({ tier: 'firstParty', category: 'ai', value: 1, weight: 0.85 }),
      result({ tier: 'inferential', category: 'ai', value: 1, weight: 0.9 }),
    ];
    expect(combineAxis(sigs, 'ai')).toBeGreaterThan(INFERENTIAL_CEILING);
  });
});

describe('levelFor', () => {
  const t = { badge: 0.45, warn: 0.7 };
  it('maps scores to none/badge/warn', () => {
    expect(levelFor(0.2, t)).toBe('none');
    expect(levelFor(0.45, t)).toBe('badge');
    expect(levelFor(0.69, t)).toBe('badge');
    expect(levelFor(0.7, t)).toBe('warn');
  });
});

describe('confidenceFor', () => {
  it('is high when a first-party/curated/user signal fired', () => {
    expect(confidenceFor([result({ tier: 'firstParty', value: 1, weight: 0.8 })], 'ai')).toBe(
      'high',
    );
  });
  it('is medium for >=2 inferential signals', () => {
    const sigs = [
      result({ tier: 'inferential', value: 0.5, weight: 0.3 }),
      result({ tier: 'inferential', value: 0.5, weight: 0.3 }),
    ];
    expect(confidenceFor(sigs, 'ai')).toBe('medium');
  });
  it('is low for a single inferential signal', () => {
    expect(confidenceFor([result({ tier: 'inferential', value: 0.5, weight: 0.3 })], 'ai')).toBe(
      'low',
    );
  });
});
