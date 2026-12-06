import { beforeEach, expect, it, vi } from 'vitest';

import { ConflictError } from '@/libs/errors';

import { onRequestError } from './instrumentation';

const { captureRequestError, env } = vi.hoisted(() => ({
  captureRequestError: vi.fn(),
  env: {
    NEXT_PUBLIC_SENTRY_DSN: undefined as string | undefined,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: false,
  },
}));

vi.mock('@sentry/nextjs', () => ({ captureRequestError }));
vi.mock('@/libs/env', () => ({ Env: env, IS_PRODUCTION: false }));

const request = { path: '/', method: 'GET', headers: {} };
const context = { routerKind: 'App Router', routePath: '/', routeType: 'render' };

beforeEach(() => {
  vi.clearAllMocks();
  env.NEXT_PUBLIC_SENTRY_DSN = undefined;
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = false;
});

it('does not capture request errors when Sentry is disabled', () => {
  onRequestError(new Error('boom'), request, context);

  expect(captureRequestError).not.toHaveBeenCalled();
});

it('does not capture expected application errors', () => {
  env.NEXT_PUBLIC_SENTRY_DSN = 'https://public@example.ingest.sentry.io/123';

  onRequestError(new ConflictError(), request, context);

  expect(captureRequestError).not.toHaveBeenCalled();
});

it('captures unexpected request errors when configured', () => {
  env.NEXT_PUBLIC_SENTRY_DSN = 'https://public@example.ingest.sentry.io/123';
  const error = new Error('boom');

  onRequestError(error, request, context);

  expect(captureRequestError).toHaveBeenCalledWith(error, request, context);
});

it('captures unexpected request errors when local Spotlight is enabled without a DSN', () => {
  env.NEXT_PUBLIC_SENTRY_SPOTLIGHT = true;
  const error = new Error('boom');

  onRequestError(error, request, context);

  expect(captureRequestError).toHaveBeenCalledWith(error, request, context);
});
