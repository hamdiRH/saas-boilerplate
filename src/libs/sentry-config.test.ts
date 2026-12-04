import { beforeEach, expect, it, vi } from 'vitest';

const { env } = vi.hoisted(() => ({
  env: {
    NEXT_PUBLIC_SENTRY_DSN: undefined as string | undefined,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: false,
    NODE_ENV: 'development',
  },
}));

beforeEach(() => {
  vi.resetModules();
  env.NEXT_PUBLIC_SENTRY_DSN = undefined;
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = false;
  env.NODE_ENV = 'development';
  vi.doMock('@/libs/env', () => ({
    Env: env,
    IS_PRODUCTION: env.NODE_ENV === 'production',
  }));
});

it('disables Sentry when there is no DSN and Spotlight is off', async () => {
  const { getSentryDsn, isSentryEnabled } = await import('./sentry-config');

  expect(getSentryDsn()).toBeUndefined();
  expect(isSentryEnabled()).toBe(false);
});

it('uses the local placeholder DSN only when Spotlight is enabled outside production', async () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  const { getSentryDsn, isSpotlightEnabled } = await import('./sentry-config');

  expect(isSpotlightEnabled()).toBe(true);
  expect(getSentryDsn()).toBe('https://spotlight@localhost/0');
});

it('prefers the configured Sentry DSN', async () => {
  env.NEXT_PUBLIC_SENTRY_DSN = 'https://public@example.ingest.sentry.io/123';
  const { getSentryDsn } = await import('./sentry-config');

  expect(getSentryDsn()).toBe('https://public@example.ingest.sentry.io/123');
});

it('never enables Spotlight in production', async () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  env.NODE_ENV = 'production';
  const { getSentryDsn, isSpotlightEnabled } = await import('./sentry-config');

  expect(isSpotlightEnabled()).toBe(false);
  expect(getSentryDsn()).toBeUndefined();
});
