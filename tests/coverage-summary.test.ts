import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { formatCoverageSummary } from '../scripts/coverage-summary.mjs';

describe('formatCoverageSummary', () => {
  it('groups files by source folder and prints the total metrics', () => {
    const cwd = process.cwd();
    const summary = {
      total: {
        lines: { pct: 52.56 },
        branches: { pct: 54.29 },
      },
      [path.resolve(cwd, 'src/components/forms/login.ts')]: {
        lines: { covered: 2, total: 5 },
      },
      [path.resolve(cwd, 'src/components/forms/register.ts')]: {
        lines: { covered: 1, total: 5 },
      },
    };

    expect(formatCoverageSummary(summary, cwd)).toBe(
      'TOTAL lines: 52.56%  branches: 54.29%\n\n 30%  src/components/forms  (3/10)',
    );
  });

  it('reports files with no executable lines as fully covered', () => {
    const cwd = process.cwd();
    const summary = {
      total: {
        lines: { pct: 100 },
        branches: { pct: 100 },
      },
      [path.resolve(cwd, 'src/utils/types.ts')]: {
        lines: { covered: 0, total: 0 },
      },
    };

    expect(formatCoverageSummary(summary, cwd)).toContain('100%  src/utils/types.ts  (0/0)');
  });
});
