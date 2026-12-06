import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

const DEFAULT_NAME = 'Nexora';
const ALLOWED = new Set([path.join('src', 'libs', 'env.ts')]);

it('keeps the product name in environment config or translation placeholders', () => {
  const offenders = (readdirSync('src', { recursive: true }) as string[])
    .map((file) => path.join('src', file))
    .filter(
      (file) =>
        /\.(?:ts|tsx|json|css)$/u.test(file) &&
        !/\.(?:test|stories)\.tsx?$/u.test(file) &&
        !ALLOWED.has(file),
    )
    .filter((file) => readFileSync(file, 'utf-8').includes(DEFAULT_NAME));

  expect(
    offenders,
    `Use brand.name / {appName} instead of the literal name in:\n${offenders.join('\n')}`,
  ).toEqual([]);
});
