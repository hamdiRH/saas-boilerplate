import { describe, expect, it } from 'vitest';

import { cumulative, fillDays, lastDays, windowStart } from './chart-series';

const NOW = new Date('2026-03-10T15:30:00.000Z');

describe('lastDays', () => {
  it('ends today and counts back inclusive', () => {
    expect(lastDays(3, NOW)).toEqual(['2026-03-08', '2026-03-09', '2026-03-10']);
  });

  it('crosses month boundaries', () => {
    expect(lastDays(3, new Date('2026-03-01T00:00:00.000Z'))).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
    ]);
  });
});

describe('fillDays', () => {
  it('fills the gaps with zero', () => {
    expect(fillDays([{ day: '2026-03-09', value: 4 }], 3, NOW)).toEqual([
      { day: '2026-03-08', value: 0 },
      { day: '2026-03-09', value: 4 },
      { day: '2026-03-10', value: 0 },
    ]);
  });

  it('ignores rows outside the window', () => {
    expect(
      fillDays([{ day: '2025-01-01', value: 9 }], 2, NOW).every((row) => row.value === 0),
    ).toBe(true);
  });
});

describe('cumulative', () => {
  it('adds the baseline', () => {
    expect(cumulative([1, 0, 2], 5)).toEqual([6, 6, 8]);
  });
});

describe('windowStart', () => {
  it('is the start of the first day in the window', () => {
    expect(windowStart(3, NOW).toISOString()).toBe('2026-03-08T00:00:00.000Z');
  });
});
