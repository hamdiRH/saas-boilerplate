import { expect, it } from 'vitest';

import { resolveAppUrl } from './app-url';

it('an explicit URL always wins (production)', () => {
  expect(
    resolveAppUrl({ appUrl: 'https://app.example.com', vercelUrl: 'x-git-main.vercel.app' }),
  ).toBe('https://app.example.com');
});

it('previews fall back to the deployment host', () => {
  expect(resolveAppUrl({ vercelUrl: 'my-app-git-feature-team.vercel.app' })).toBe(
    'https://my-app-git-feature-team.vercel.app',
  );
});

it('returns nothing when there is nothing to derive from (the env schema then validates)', () => {
  expect(resolveAppUrl({})).toBeUndefined();
});

it('an empty explicit URL counts as unset', () => {
  expect(resolveAppUrl({ appUrl: '', vercelUrl: 'p.vercel.app' })).toBe('https://p.vercel.app');
});
