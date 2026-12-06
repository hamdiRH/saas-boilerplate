import { expect, it } from 'vitest';

import { loadEnvRows, missingDescriptions, renderTables } from '../../scripts/docs-env';

it('identifies environment variables without descriptions', () => {
  expect(
    missingDescriptions([
      { name: 'UNLISTED_VARIABLE', scope: 'server', required: false, defaultValue: undefined },
    ]),
  ).toEqual(['UNLISTED_VARIABLE']);
});

it('has descriptions for every variable in the real environment schema', () => {
  const rows = loadEnvRows();
  expect(missingDescriptions(rows), 'Add missing descriptions to scripts/env-metadata.ts').toEqual(
    [],
  );
  expect(rows).toContainEqual({
    name: 'BETTER_AUTH_SECRET',
    scope: 'server',
    required: true,
    defaultValue: undefined,
  });
  expect(rows).toContainEqual({
    name: 'NEXT_PUBLIC_APP_URL',
    scope: 'client',
    required: true,
    defaultValue: undefined,
  });
  expect(rows).toContainEqual({
    name: 'DATABASE_URL',
    scope: 'server',
    required: false,
    defaultValue: undefined,
  });
  expect(rows).toContainEqual({
    name: 'LOG_LEVEL',
    scope: 'server',
    required: false,
    defaultValue: "'info'",
  });
}, 15_000);

it('renders grouped tables and marks required variables', () => {
  const markdown = renderTables([
    {
      name: 'BETTER_AUTH_SECRET',
      scope: 'server',
      required: true,
      defaultValue: undefined,
    },
  ]);

  expect(markdown).toContain('### Authentication');
  expect(markdown).toContain('| `BETTER_AUTH_SECRET` | server | **yes** |');
});
