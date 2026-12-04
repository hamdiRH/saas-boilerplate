import { beforeEach, expect, it, vi } from 'vitest';

import { ConflictError } from '@/libs/errors';

import { reportError } from './sentry';

const { captureException, captureRouterTransitionStart, env, init } = vi.hoisted(() => ({
  captureException: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
  env: { NEXT_PUBLIC_SENTRY_DSN: undefined as string | undefined },
  init: vi.fn(),
}));

vi.mock('@sentry/nextjs', () => ({ captureException, captureRouterTransitionStart, init }));
vi.mock('@/libs/env', () => ({ Env: env, IS_PRODUCTION: false }));

beforeEach(() => {
  vi.clearAllMocks();
  env.NEXT_PUBLIC_SENTRY_DSN = undefined;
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
