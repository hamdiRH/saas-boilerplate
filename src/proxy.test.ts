import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { REQUEST_ID_HEADER } from './libs/request-id';
import proxy from './proxy';

const { getSessionCookie, intlMiddleware } = vi.hoisted(() => ({
  getSessionCookie: vi.fn(),
  intlMiddleware: vi.fn(),
}));

vi.mock('better-auth/cookies', () => ({ getSessionCookie }));
vi.mock('next-intl/middleware', () => ({ default: () => intlMiddleware }));

beforeEach(() => {
  vi.clearAllMocks();
  getSessionCookie.mockReturnValue('session');
  intlMiddleware.mockReturnValue(NextResponse.next());
});

describe('proxy request IDs', () => {
  it('forwards a valid request ID to next-intl and echoes it on the response', () => {
    const request = new NextRequest('https://app.test/', {
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = proxy(request);
    const [forwardedRequest] = intlMiddleware.mock.calls[0] ?? [];

    expect(forwardedRequest).toBeInstanceOf(NextRequest);
    expect(forwardedRequest.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
  });

  it('replaces an unsafe incoming ID and uses the generated ID consistently', () => {
    const request = new NextRequest('https://app.test/', {
      headers: { [REQUEST_ID_HEADER]: 'bad value!' },
    });

    const response = proxy(request);
    const [forwardedRequest] = intlMiddleware.mock.calls[0] ?? [];
    const responseId = response.headers.get(REQUEST_ID_HEADER);

    expect(responseId).toMatch(/^[A-Za-z0-9._-]{8,64}$/u);
    expect(responseId).not.toBe('bad value!');
    expect(forwardedRequest.headers.get(REQUEST_ID_HEADER)).toBe(responseId);
  });

  it('includes the request ID on optimistic authentication redirects', () => {
    getSessionCookie.mockReturnValueOnce(null);
    const request = new NextRequest('https://app.test/dashboard', {
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(intlMiddleware).not.toHaveBeenCalled();
  });
});
