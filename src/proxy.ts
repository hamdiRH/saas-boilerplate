import { getSessionCookie } from 'better-auth/cookies';
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

import { routing } from './i18n/routing';
import { protectRequest } from './libs/arcjet';
import { denyResponse } from './libs/proxy-responses';
import { REQUEST_ID_HEADER, resolveRequestId, withRequestIdHeader } from './libs/request-id';
import { buildSignInRedirect, isProtectedPath, splitLocale } from './libs/route-guard';

const intlMiddleware = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
  const { pathname, search } = request.nextUrl;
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

  // ⚠️ OPTIMISTIC: only checks that a session cookie EXISTS (ADR-003).
  // The real validation happens in src/data/session.ts on every page and action.
  if (isProtectedPath(path) && !getSessionCookie(request)) {
    const response = NextResponse.redirect(
      new URL(buildSignInRedirect(pathname, search), request.url),
    );
    response.headers.set(REQUEST_ID_HEADER, requestId);
    return response;
  }

  const requestWithId = new NextRequest(request, {
    headers: withRequestIdHeader(request.headers, requestId),
  });
  const response = intlMiddleware(requestWithId);
  response.headers.set(REQUEST_ID_HEADER, requestId);
  return response;
}

export const config = {
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)', '/api/auth/:path*'],
};
