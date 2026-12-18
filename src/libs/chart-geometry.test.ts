import { describe, expect, it } from 'vitest';

import { areaPath, linePath, niceMax, percentOf, pickLabels, scalePoints } from './chart-geometry';

describe('scalePoints', () => {
  it('centres each value in its own column and flips the y axis', () => {
    expect(scalePoints([0, 10], 10)).toEqual([
      { x: 25, y: 100 },
      { x: 75, y: 0 },
    ]);
  });

  it('survives an all-zero series', () => {
    expect(scalePoints([0, 0], 0).every((point) => point.y === 100)).toBe(true);
  });

  it('never plots below the baseline for negative input', () => {
    expect(scalePoints([-5], 10)[0]?.y).toBe(100);
  });
});

describe('paths', () => {
  it('returns empty strings for no points', () => {
    expect(linePath([])).toBe('');
    expect(areaPath([])).toBe('');
  });

  it('draws a single point as a move command', () => {
    expect(linePath([{ x: 50, y: 40 }])).toBe('M50 40');
  });

  it('keeps control points between the neighbouring y values', () => {
    const path = linePath([
      { x: 10, y: 90 },
      { x: 30, y: 10 },
      { x: 50, y: 10 },
      { x: 70, y: 90 },
    ]);
    const ys = path
      .split('C')
      .slice(1)
      .flatMap((segment) => {
        const [, y1, , y2] = segment.trim().split(' ').map(Number);
        return [y1 ?? 0, y2 ?? 0];
      });
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(90);
  });

  it('closes the area down to the baseline', () => {
    const path = areaPath(
      [
        { x: 10, y: 20 },
        { x: 90, y: 30 },
      ],
      100,
    );
    expect(path.endsWith('L90 100 L10 100 Z')).toBe(true);
  });
});

describe('niceMax', () => {
  it.each([
    [0, 4],
    [3, 4],
    [6, 8],
    [12, 12],
    [17, 20],
    [101, 120],
  ])('rounds %s up to %s', (input, expected) => {
    expect(niceMax(input)).toBe(expected);
  });

  it('always yields a ceiling whose quarter marks are whole numbers', () => {
    for (let value = 1; value < 500; value += 7) {
      expect(niceMax(value) % 4).toBe(0);
      expect(niceMax(value)).toBeGreaterThanOrEqual(value);
    }
  });
});

describe('percentOf', () => {
  it('guards against a zero total', () => {
    expect(percentOf(3, 0)).toBe(0);
    expect(percentOf(1, 4)).toBe(25);
  });
});

describe('pickLabels', () => {
  it('returns everything when there are few labels', () => {
    expect(pickLabels(['a', 'b'], 5)).toHaveLength(2);
  });

  it('includes the first and last label when thinning', () => {
    const picked = pickLabels(
      Array.from({ length: 30 }, (_, index) => index),
      5,
    );
    expect(picked.map((item) => item.index)).toEqual([0, 7, 15, 22, 29]);
  });
});
