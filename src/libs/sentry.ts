import * as Sentry from '@sentry/nextjs';

import { AppError } from '@/libs/errors';
import { redactValue } from '@/libs/logger-redaction';
import { isSentryEnabled } from '@/libs/sentry-config';

interface Context {
  requestId?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

export function setRequestTag(requestId: string): void {
  Sentry.getCurrentScope().setTag('requestId', requestId);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function reportError(error: unknown, { requestId, tags, extra }: Context = {}): void {
  if (!isSentryEnabled() || error instanceof AppError) {
    return;
  }

  const redactedExtra = extra ? redactValue(extra) : undefined;

  Sentry.captureException(error, {
    tags: { ...(requestId ? { requestId } : {}), ...tags },
    extra: isRecord(redactedExtra) ? redactedExtra : undefined,
  });
}
