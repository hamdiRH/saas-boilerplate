import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { REQUEST_ID_HEADER } from './libs/request-id';
import proxy, { config } from './proxy';

const { env, getSessionCookie, intlMiddleware, protectRequest } = vi.hoisted(() => ({
  env: {
    ALLOW_LOCAL_SERVICES: false,
    CSP_MODE: 'report-only',
    NODE_ENV: 'test',
    NEXT_PUBLIC_SENTRY_DSN: undefined as string | undefined,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: false,
  },
  getSessionCookie: vi.fn(),
  intlMiddleware: vi.fn(),
  protectRequest: vi.fn(),
}));

vi.mock('./libs/env', () => ({ Env: env }));
vi.mock('better-auth/cookies', () => ({ getSessionCookie }));
vi.mock('next-intl/middleware', () => ({ default: () => intlMiddleware }));
vi.mock('./libs/arcjet', () => ({ protectRequest }));

beforeEach(() => {
  vi.clearAllMocks();
  getSessionCookie.mockReturnValue('session');
  intlMiddleware.mockReturnValue(NextResponse.next());
  protectRequest.mockResolvedValue({ allowed: true });
  Object.assign(env, {
    ALLOW_LOCAL_SERVICES: false,
    CSP_MODE: 'report-only',
    NODE_ENV: 'test',
    NEXT_PUBLIC_SENTRY_DSN: undefined,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: false,
  });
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

  it('does not upgrade the HTTP-only local E2E origin in a production build', async () => {
    Object.assign(env, {
      ALLOW_LOCAL_SERVICES: true,
      CSP_MODE: 'enforce',
      NODE_ENV: 'production',
    });
    const request = new NextRequest('http://localhost:3100/');

    const response = await proxy(request);

    expect(response.headers.get('content-security-policy')).not.toContain(
      'upgrade-insecure-requests',
    );
  });

  it('matches page routes, the auth API and the analytics proxy only', () => {
    expect(config.matcher).toHaveLength(3);
    expect(config.matcher.slice(1)).toEqual(['/api/auth/:path*', '/ingest/:path*']);
  });
});

describe('proxy routing contract', () => {
  it("returns next-intl's own response so redirects keep their status", async () => {
    const redirect = NextResponse.redirect('https://app.test/fr/sign-in', 307);
    intlMiddleware.mockReturnValue(redirect);

    const response = await proxy(new NextRequest('https://app.test/sign-in'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://app.test/fr/sign-in');
  });

  it('strips cookies before analytics requests leave for PostHog', async () => {
    const response = await proxy(
      new NextRequest('https://app.test/ingest/e/', { headers: { cookie: 'session=secret' } }),
    );

    expect(response.headers.get('x-middleware-request-cookie')).toBeNull();
    expect(protectRequest).not.toHaveBeenCalled();
  });

  it('leaves the generated icon routes outside the locale rewrite', () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`, 'u');
    expect(pattern.test('/icon')).toBe(false);
    expect(pattern.test('/apple-icon')).toBe(false);
    expect(pattern.test('/pricing')).toBe(true);
    expect(pattern.test('/iconography')).toBe(true);
  });
});
