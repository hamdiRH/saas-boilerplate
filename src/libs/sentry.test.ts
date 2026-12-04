import { beforeEach, expect, it, vi } from 'vitest';

import { ConflictError } from '@/libs/errors';

import { reportError } from './sentry';

const {
  captureException,
  captureRouterTransitionStart,
  env,
  init,
  spotlightBrowserIntegration,
  spotlightIntegration,
} = vi.hoisted(() => ({
  captureException: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
  env: {
    NEXT_PUBLIC_SENTRY_DSN: undefined as string | undefined,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: false,
  },
  init: vi.fn(),
  spotlightBrowserIntegration: vi.fn(() => ({ name: 'SpotlightBrowser' })),
  spotlightIntegration: vi.fn(() => ({ name: 'Spotlight' })),
}));

vi.mock('@sentry/nextjs', () => ({
  captureException,
  captureRouterTransitionStart,
  init,
  spotlightBrowserIntegration,
  spotlightIntegration,
}));
vi.mock('@/libs/env', () => ({ Env: env, IS_PRODUCTION: false }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  env.NEXT_PUBLIC_SENTRY_DSN = undefined;
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = false;
});

it('does not send events when Sentry is disabled', () => {
  expect(() =>
    reportError(new Error('boom'), { requestId: 'r1', extra: { password: 'secret' } }),
  ).not.toThrow();
  expect(captureException).not.toHaveBeenCalled();
});

it('does not initialize either SDK runtime without a DSN', async () => {
  await import('../sentry.server.config');
  await import('../instrumentation-client');

  expect(init).not.toHaveBeenCalled();
});

it('initializes both runtimes with the local Spotlight DSN and event scrubbing', async () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;

  await import('../sentry.server.config');
  await import('../instrumentation-client');

  expect(init).toHaveBeenCalledTimes(2);
  expect(init).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      dsn: 'https://spotlight@localhost/0',
      beforeSend: expect.any(Function),
      beforeSendTransaction: expect.any(Function),
      integrations: [{ name: 'Spotlight' }],
    }),
  );
  expect(init).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      dsn: 'https://spotlight@localhost/0',
      beforeSend: expect.any(Function),
      beforeSendTransaction: expect.any(Function),
      integrations: [{ name: 'SpotlightBrowser' }],
    }),
  );
  expect(spotlightIntegration).toHaveBeenCalledOnce();
  expect(spotlightBrowserIntegration).toHaveBeenCalledOnce();
});

it('reports unexpected errors with redacted context', () => {
  env.NEXT_PUBLIC_SENTRY_DSN = 'https://public@example.ingest.sentry.io/123';
  const error = new Error('boom');

  reportError(error, {
    requestId: 'r1',
    tags: { boundary: 'route' },
    extra: { password: 'secret', safe: 'value' },
  });

  expect(captureException).toHaveBeenCalledWith(error, {
    tags: { boundary: 'route', requestId: 'r1' },
    extra: { password: '[REDACTED]', safe: 'value' },
  });
});

it('does not report expected application errors', () => {
  env.NEXT_PUBLIC_SENTRY_DSN = 'https://public@example.ingest.sentry.io/123';

  reportError(new ConflictError());

  expect(captureException).not.toHaveBeenCalled();
});

it('reports errors to local Spotlight without a Sentry DSN', () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  const error = new Error('boom');

  reportError(error);

  expect(captureException).toHaveBeenCalledWith(error, {
    tags: {},
    extra: undefined,
  });
});
