import 'server-only';
import { getLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { redirect } from '@/i18n/navigation';
import { Env } from '@/libs/env';
import { AuthorizationError } from '@/libs/errors';
import { isPlatformAdmin } from '@/libs/platform-admin';

import type { Session } from './session';
import { getSessionOrThrow, requireSession } from './session';

/** Non-admins receive a 404 so the console's existence is not advertised. */
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (!isPlatformAdmin(session.user)) {
    notFound();
  }

  if (Env.ADMIN_REQUIRE_MFA && !session.user.twoFactorEnabled) {
    return redirect({ href: '/dashboard/account/security', locale: await getLocale() });
  }
  return session;
}

/** Server Actions throw typed errors rather than redirecting. */
export async function getAdminOrThrow(): Promise<Session> {
  const session = await getSessionOrThrow();
  if (!isPlatformAdmin(session.user)) {
    throw new AuthorizationError();
  }
  if (Env.ADMIN_REQUIRE_MFA && !session.user.twoFactorEnabled) {
    throw new AuthorizationError({ messageKey: 'admin.user.mfaRequired' });
  }
  return session;
}
