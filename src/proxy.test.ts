import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { REQUEST_ID_HEADER } from './libs/request-id';
import proxy, { config } from './proxy';

const { getSessionCookie, intlMiddleware, protectRequest } = vi.hoisted(() => ({
  getSessionCookie: vi.fn(),
  intlMiddleware: vi.fn(),
  protectRequest: vi.fn(),
}));

vi.mock('better-auth/cookies', () => ({ getSessionCookie }));
vi.mock('next-intl/middleware', () => ({ default: () => intlMiddleware }));
vi.mock('./libs/arcjet', () => ({ protectRequest }));

beforeEach(() => {
  vi.clearAllMocks();
  getSessionCookie.mockReturnValue('session');
  intlMiddleware.mockReturnValue(NextResponse.next());
  protectRequest.mockResolvedValue({ allowed: true });
});

describe('proxy request IDs', () => {
  it('forwards a valid request ID to next-intl and echoes it on the response', async () => {
    const request = new NextRequest('https://app.test/', {
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = await proxy(request);
    const [forwardedRequest] = intlMiddleware.mock.calls[0] ?? [];

    expect(forwardedRequest).toBeInstanceOf(NextRequest);
    expect(forwardedRequest.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(protectRequest).toHaveBeenCalledWith(request, { pathname: '/' });
  });

  it('replaces an unsafe incoming ID and uses the generated ID consistently', async () => {
    const request = new NextRequest('https://app.test/', {
      headers: { [REQUEST_ID_HEADER]: 'bad value!' },
    });

    const response = await proxy(request);
    const [forwardedRequest] = intlMiddleware.mock.calls[0] ?? [];
    const responseId = response.headers.get(REQUEST_ID_HEADER);

    expect(responseId).toMatch(/^[A-Za-z0-9._-]{8,64}$/u);
    expect(responseId).not.toBe('bad value!');
    expect(forwardedRequest.headers.get(REQUEST_ID_HEADER)).toBe(responseId);
  });

  it('includes the request ID on optimistic authentication redirects', async () => {
    getSessionCookie.mockReturnValueOnce(null);
    const request = new NextRequest('https://app.test/dashboard', {
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = await proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(intlMiddleware).not.toHaveBeenCalled();
  });

  it('blocks page requests before auth and locale handling', async () => {
    protectRequest.mockResolvedValueOnce({
      allowed: false,
      reason: 'bot',
      status: 403,
    });
    const request = new NextRequest('https://app.test/dashboard', {
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = await proxy(request);

    expect(response.status).toBe(403);
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    await expect(response.text()).resolves.toBe('Automated traffic is not allowed.');
    expect(getSessionCookie).not.toHaveBeenCalled();
    expect(intlMiddleware).not.toHaveBeenCalled();
  });

  it('protects and forwards Better Auth requests without locale handling', async () => {
    const request = new NextRequest('https://app.test/api/auth/sign-in/email', {
      method: 'POST',
      headers: { [REQUEST_ID_HEADER]: 'trace-12345678' },
    });

    const response = await proxy(request);

    expect(protectRequest).toHaveBeenCalledWith(request, {
      pathname: '/api/auth/sign-in/email',
    });
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
    expect(response.headers.get('x-middleware-request-x-request-id')).toBe('trace-12345678');
    expect(getSessionCookie).not.toHaveBeenCalled();
    expect(intlMiddleware).not.toHaveBeenCalled();
  });

  it('returns an API denial for blocked authentication requests', async () => {
    protectRequest.mockResolvedValueOnce({
      allowed: false,
      reason: 'rate_limit',
      status: 429,
    });
    const request = new NextRequest('https://app.test/api/auth/sign-in/email', {
      method: 'POST',
    });

    const response = await proxy(request);

    expect(response.status).toBe(429);
    expect(response.headers.get(REQUEST_ID_HEADER)).toMatch(/^[A-Za-z0-9._-]{8,64}$/u);
    await expect(response.json()).resolves.toEqual({
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down.',
    });
    expect(intlMiddleware).not.toHaveBeenCalled();
  });

  it('adds a CSP to strict dynamic pages and forwards it to next-intl', async () => {
    const request = new NextRequest('https://app.test/sign-in');

    const response = await proxy(request);
    const [forwardedRequest] = intlMiddleware.mock.calls[0] ?? [];

    expect(forwardedRequest.headers.get('content-security-policy')).toContain(`'unsafe-inline'`);
    expect(response.headers.get('content-security-policy-report-only')).toContain(
      `'unsafe-inline'`,
    );
  });

  it('matches page routes and the auth API only', () => {
    expect(config.matcher).toEqual([
      '/((?!api|trpc|ingest|_next|_vercel|.*\\..*).*)',
      '/api/auth/:path*',
    ]);
  });
});
