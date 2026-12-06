import { NextResponse } from 'next/server';

import type { Verdict } from '@/libs/arcjet-decision';
import { REQUEST_ID_HEADER } from '@/libs/request-id';

const MESSAGES = {
  rate_limit: 'Too many requests. Please slow down.',
  bot: 'Automated traffic is not allowed.',
  shield: 'Request blocked.',
  email: 'Please use a valid, permanent email address.',
  other: 'Request blocked.',
} as const;

const CODES = {
  rate_limit: 'RATE_LIMITED',
  bot: 'BLOCKED',
  shield: 'BLOCKED',
  email: 'EMAIL_REJECTED',
  other: 'BLOCKED',
} as const;

export function denyResponse(
  verdict: Extract<Verdict, { allowed: false }>,
  requestId: string,
  isApi: boolean,
): NextResponse {
  const response = isApi
    ? NextResponse.json(
        { code: CODES[verdict.reason], message: MESSAGES[verdict.reason] },
        { status: verdict.status },
      )
    : new NextResponse(MESSAGES[verdict.reason], {
        status: verdict.status,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });

  response.headers.set(REQUEST_ID_HEADER, requestId);
  if (verdict.reason === 'rate_limit') {
    response.headers.set('Retry-After', '60');
  }
  return response;
}
