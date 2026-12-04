import { describe, expect, it } from 'vitest';

import { interpretDecision, wouldHaveDenied } from './arcjet-decision';
import type { DecisionLike } from './arcjet-decision';

const decision = (
  denied: boolean,
  kind?: 'rate' | 'bot' | 'shield' | 'email',
  results: DecisionLike['results'] = [],
): DecisionLike => ({
  isDenied: () => denied,
  reason: {
    isRateLimit: () => kind === 'rate',
    isBot: () => kind === 'bot',
    isShield: () => kind === 'shield',
    isEmail: () => kind === 'email',
  },
  results,
});

describe('interpretDecision', () => {
  it('allows allowed decisions', () => {
    expect(interpretDecision(decision(false))).toEqual({ allowed: true });
  });

  it.each([
    ['rate', 'rate_limit', 429],
    ['bot', 'bot', 403],
    ['shield', 'shield', 403],
    ['email', 'email', 400],
  ] as const)('maps %s denials to %s / HTTP %i', (kind, reason, status) => {
    expect(interpretDecision(decision(true, kind))).toEqual({ allowed: false, reason, status });
  });

  it('treats unknown denials as 403', () => {
    expect(interpretDecision(decision(true))).toEqual({
      allowed: false,
      reason: 'other',
      status: 403,
    });
  });
});

it('detects a denial that ran in DRY_RUN without treating it as a block', () => {
  expect(
    wouldHaveDenied(decision(false, undefined, [{ state: 'DRY_RUN', conclusion: 'DENY' }])),
  ).toBe(true);
  expect(wouldHaveDenied(decision(false, undefined, [{ state: 'RUN', conclusion: 'ALLOW' }]))).toBe(
    false,
  );
  expect(wouldHaveDenied(decision(false))).toBe(false);
});
