import { expect, it } from 'vitest';

import { findInvalidCommands } from '../../scripts/check-docs-commands.mjs';

it('reports unknown commands with the source file and line', () => {
  const content = [
    'Run `pnpm test`.',
    'Use `pnpm exec oxlint`.',
    'The heading says pnpm only.',
    'Try `pnpm docs:misspelled`.',
    '$ pnpm also:missing',
  ].join('\n');

  expect(findInvalidCommands('docs/example.md', content, new Set(['test']))).toEqual([
    'docs/example.md:4  "pnpm docs:misspelled" is not a script',
    'docs/example.md:5  "pnpm also:missing" is not a script',
  ]);
});
