import { splitLocale } from '@/libs/route-guard';

export type RouteKind =
  | 'page'
  | 'contact'
  | 'auth-api'
  | 'auth-signup'
  | 'auth-email-link'
  | 'auth-sign-in';

const AUTH_API_PATH = '/api/auth';

function isSameOrChildPath(pathname: string, routePath: string): boolean {
  return pathname === routePath || pathname.startsWith(`${routePath}/`);
}

export function classifyRoute(pathname: string, method = 'GET'): RouteKind {
  if (method === 'POST' && splitLocale(pathname).path === '/contact') {
    return 'contact';
  }

  if (!isSameOrChildPath(pathname, AUTH_API_PATH)) {
    return 'page';
  }

  if (isSameOrChildPath(pathname, `${AUTH_API_PATH}/sign-up`)) {
    return 'auth-signup';
  }
  if (isSameOrChildPath(pathname, `${AUTH_API_PATH}/sign-in/email`)) {
    return 'auth-sign-in';
  }
  if (
    isSameOrChildPath(pathname, `${AUTH_API_PATH}/sign-in/magic-link`) ||
    isSameOrChildPath(pathname, `${AUTH_API_PATH}/request-password-reset`) ||
    isSameOrChildPath(pathname, `${AUTH_API_PATH}/forget-password`) ||
    isSameOrChildPath(pathname, `${AUTH_API_PATH}/send-verification-email`)
  ) {
    return 'auth-email-link';
  }

  return 'auth-api';
}

export const kindsWithEmail: readonly RouteKind[] = ['auth-signup', 'auth-email-link'];
