import { getSessionCookie } from 'better-auth/cookies';
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

import { routing } from './i18n/routing';
import { REQUEST_ID_HEADER, resolveRequestId, withRequestIdHeader } from './libs/request-id';
import { buildSignInRedirect, isProtectedPath, splitLocale } from './libs/route-guard';

const intlMiddleware = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
  const { pathname, search } = request.nextUrl;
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
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)'],
};
