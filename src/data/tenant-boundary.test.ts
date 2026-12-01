import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

const FEATURE_DIRS = ['src/app', 'src/components', 'src/actions'];
const FORBIDDEN = /^import (?!type\b).*from ['"]@\/db\/(?:client|schema)/mu;

function files(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .filter((file) => /\.(?:ts|tsx)$/u.test(file))
    .map((file) => path.join(dir, file));
}

it('keeps feature code from importing the database client or tables directly', () => {
  const offenders = FEATURE_DIRS.flatMap(files).filter((file) =>
    FORBIDDEN.test(readFileSync(file, 'utf-8')),
  );

  expect(offenders, `Import via src/data instead:\n${offenders.join('\n')}`).toEqual([]);
});
