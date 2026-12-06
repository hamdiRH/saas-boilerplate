import { getSessionCookie } from 'better-auth/cookies';
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

import { routing } from './i18n/routing';
import { protectRequest } from './libs/arcjet';
import { buildCsp, connectSourcesFor, usesStrictCsp } from './libs/csp';
import { Env } from './libs/env';
import { denyResponse } from './libs/proxy-responses';
import { REQUEST_ID_HEADER, resolveRequestId, withRequestIdHeader } from './libs/request-id';
import { buildSignInRedirect, isProtectedPath, splitLocale } from './libs/route-guard';

const intlMiddleware = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // The PostHog rewrite is same-origin, so the browser would attach the session cookie to it.
  if (pathname.startsWith('/ingest/')) {
    const headers = new Headers(request.headers);
    headers.delete('cookie');
    headers.delete('authorization');
    return NextResponse.next({ request: { headers } });
  }

  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
  const isAuthApi = pathname === '/api/auth' || pathname.startsWith('/api/auth/');

  const verdict = await protectRequest(request, { pathname });
  if (!verdict.allowed) {
    return denyResponse(verdict, requestId, isAuthApi);
  }

  if (isAuthApi) {
    const response = NextResponse.next({
      request: { headers: withRequestIdHeader(request.headers, requestId) },
    });
    response.headers.set(REQUEST_ID_HEADER, requestId);
    return response;
  }

  const { path } = splitLocale(pathname);
  const forwardedHeaders = withRequestIdHeader(request.headers, requestId);
  let cspHeader: { name: string; value: string } | undefined;

  if (Env.CSP_MODE !== 'off') {
    const policy = buildCsp({
      strict: usesStrictCsp(pathname),
      dev: Env.NODE_ENV !== 'production',
      connectSources: connectSourcesFor({
        sentryDsn: Env.NEXT_PUBLIC_SENTRY_DSN,
        spotlight: Env.NEXT_PUBLIC_SENTRY_SPOTLIGHT,
        dev: Env.NODE_ENV !== 'production',
      }),
      reportUri: '/api/csp-report',
      upgradeInsecure: Env.NODE_ENV === 'production' && !Env.ALLOW_LOCAL_SERVICES,
    });
    forwardedHeaders.set('Content-Security-Policy', policy);
    cspHeader = {
      name:
        Env.CSP_MODE === 'enforce'
          ? 'Content-Security-Policy'
          : 'Content-Security-Policy-Report-Only',
      value: policy,
    };
  }

  // ⚠️ OPTIMISTIC: only checks that a session cookie EXISTS (ADR-003).
  // The real validation happens in src/data/session.ts on every page and action.
  if (isProtectedPath(path) && !getSessionCookie(request)) {
    const response = NextResponse.redirect(
      new URL(buildSignInRedirect(pathname, search), request.url),
    );
    response.headers.set(REQUEST_ID_HEADER, requestId);
    if (cspHeader) {
      response.headers.set(cspHeader.name, cspHeader.value);
    }
    return response;
  }

  const requestWithId = new NextRequest(request, {
    headers: forwardedHeaders,
  });
  // Return next-intl's own response: it already forwards the request headers we set above, and
  // rebuilding it loses redirect statuses and duplicates the x-middleware-request-* headers.
  const response = intlMiddleware(requestWithId);
  response.headers.set(REQUEST_ID_HEADER, requestId);
  if (cspHeader) {
    response.headers.set(cspHeader.name, cspHeader.value);
  }
  return response;
}

export const config = {
  // icon and apple-icon are generated metadata routes outside [locale]: the locale rewrite would 404 them.
  matcher: [
    '/((?!api|trpc|ingest|_next|_vercel|icon(?:/|$)|apple-icon(?:/|$)|.*\\..*).*)',
    '/api/auth/:path*',
    '/ingest/:path*',
  ],
};
