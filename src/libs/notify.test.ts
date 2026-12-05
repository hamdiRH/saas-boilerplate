import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

const ALLOWED = new Set([
  path.join('src', 'libs', 'notify.ts'),
  path.join('src', 'components', 'ui', 'sonner.tsx'),
]);

it('only notify.ts talks to sonner, so every toast behaves the same', () => {
  const files = (readdirSync('src', { recursive: true }) as string[])
    .filter((file) => /\.(?:ts|tsx)$/u.test(file) && !/\.test\.tsx?$/u.test(file))
    .map((file) => path.join('src', file));

  const offenders = files.filter(
    (file) => !ALLOWED.has(file) && /from ['"]sonner['"]/u.test(readFileSync(file, 'utf-8')),
  );
  expect(offenders, `Use notify from '@/libs/notify':\n${offenders.join('\n')}`).toEqual([]);
});
