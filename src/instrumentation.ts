import * as Sentry from '@sentry/nextjs';

import { Env } from '@/libs/env';
import { AppError } from '@/libs/errors';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
}

export function onRequestError(
  error: unknown,
  request: Parameters<typeof Sentry.captureRequestError>[1],
  context: Parameters<typeof Sentry.captureRequestError>[2],
) {
  if (!Env.NEXT_PUBLIC_SENTRY_DSN || error instanceof AppError) {
    return;
  }

  Sentry.captureRequestError(error, request, context);
}
