import 'server-only';
import { withContext } from '@logtape/logtape';
import { headers } from 'next/headers';

import { REQUEST_ID_HEADER, resolveRequestId } from './request-id';
import { setRequestTag } from './sentry';

const OUTSIDE_REQUEST_SCOPE = 'was called outside a request scope';

export async function currentRequestId(): Promise<string> {
  try {
    const requestHeaders = await headers();
    return resolveRequestId(requestHeaders.get(REQUEST_ID_HEADER));
  } catch (error) {
    if (error instanceof Error && error.message.includes(OUTSIDE_REQUEST_SCOPE)) {
      return resolveRequestId(null);
    }

    throw error;
  }
}

export async function withRequestContext<T>(
  extra: Record<string, unknown>,
  fn: (requestId: string) => Promise<T>,
): Promise<T> {
  const requestId = await currentRequestId();
  setRequestTag(requestId);

  return withContext({ ...extra, requestId }, () => fn(requestId));
}

export function bindContext<T>(extra: Record<string, unknown>, fn: () => Promise<T>): Promise<T> {
  return withContext(extra, fn);
}
