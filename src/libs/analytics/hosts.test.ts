import { expect, it } from 'vitest';

import { analyticsUrl, posthogAssetsHost, posthogUiHost } from './hosts';

it('derives the sibling hosts for each region', () => {
  expect(posthogAssetsHost('https://eu.i.posthog.com')).toBe('https://eu-assets.i.posthog.com');
  expect(posthogAssetsHost('https://us.i.posthog.com')).toBe('https://us-assets.i.posthog.com');
  expect(posthogUiHost('https://eu.i.posthog.com')).toBe('https://eu.posthog.com');
});

it('never sends query strings or fragments to analytics', () => {
  expect(analyticsUrl('https://app.test', '/reset-password?token=SECRET#x')).toBe(
    'https://app.test/reset-password',
  );
  expect(analyticsUrl('https://app.test', '/dashboard/acme')).toBe(
    'https://app.test/dashboard/acme',
  );
});
