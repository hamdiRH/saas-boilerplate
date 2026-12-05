import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ConflictError } from '@/libs/errors';

import { reportError, setRequestTag } from './sentry';

const {
  captureException,
  captureRouterTransitionStart,
  env,
  init,
  setTag,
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
  setTag: vi.fn(),
  spotlightBrowserIntegration: vi.fn(() => ({ name: 'SpotlightBrowser' })),
  spotlightIntegration: vi.fn(() => ({ name: 'Spotlight' })),
}));

vi.mock('@sentry/nextjs', () => ({
  captureException,
  captureRouterTransitionStart,
  getCurrentScope: () => ({ setTag }),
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

afterEach(() => {
  vi.unstubAllGlobals();
});

it('does not send events when Sentry is disabled', () => {
  expect(() =>
    reportError(new Error('boom'), { requestId: 'r1', extra: { password: 'secret' } }),
  ).not.toThrow();
  expect(captureException).not.toHaveBeenCalled();
});

it('adds the request ID to the current Sentry scope', () => {
  setRequestTag('trace-12345678');

  expect(setTag).toHaveBeenCalledWith('requestId', 'trace-12345678');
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

  await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(2));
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

it('waits for the load event before initializing Sentry on marketing pages', async () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  const listeners = new Map<string, (event: Event) => void>();
  vi.stubGlobal('window', {
    location: { origin: 'http://localhost', pathname: '/pricing' },
    addEventListener: (type: string, listener: (event: Event) => void) => {
      listeners.set(type, listener);
    },
  });
  vi.stubGlobal('document', { readyState: 'loading' });

  await import('../instrumentation-client');

  expect(init).not.toHaveBeenCalled();
  listeners.get('load')?.(new Event('load'));
  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
});

it('initializes Sentry immediately on app routes', async () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  vi.stubGlobal('window', {
    location: { origin: 'http://localhost', pathname: '/dashboard/acme' },
    addEventListener: vi.fn(),
  });
  vi.stubGlobal('document', { readyState: 'loading' });

  await import('../instrumentation-client');

  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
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
