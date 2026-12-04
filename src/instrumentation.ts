import * as Sentry from '@sentry/nextjs';

import { AppError } from '@/libs/errors';
import { isSentryEnabled } from '@/libs/sentry-config';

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
  if (!isSentryEnabled() || error instanceof AppError) {
    return;
  }

  Sentry.captureRequestError(error, request, context);
}
