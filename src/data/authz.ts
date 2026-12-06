import 'server-only';
import { getLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { db } from '@/db/client';
import { redirect } from '@/i18n/navigation';
import { AuthorizationError, NotFoundError } from '@/libs/errors';
import { hasPermission } from '@/libs/permissions';
import type { PermissionRequest } from '@/libs/permissions';
import { bindContext } from '@/libs/request-context';

import { findMembership } from './org-queries';
import { getSessionOrThrow, requireSession } from './session';

/** Returns the signed-in member context or hides the organization with a 404. */
export async function requireOrgMember(orgSlug: string) {
  const session = await requireSession();
  const membership = await findMembership(db, session.user.id, orgSlug);
  if (!membership) {
    notFound();
  }
  return { session, ...membership };
}

/** Redirects members who lack a permission to their organization overview. */
export async function requirePagePermission(orgSlug: string, request: PermissionRequest) {
  const context = await requireOrgMember(orgSlug);
  if (!hasPermission(context.member.role, request)) {
    return redirect({ href: `/dashboard/${orgSlug}`, locale: await getLocale() });
  }
  return context;
}

/** Throwing variant for Server Actions and data functions. */
export async function getOrgMembershipOrThrow(orgSlug: string) {
  const session = await getSessionOrThrow();
  const membership = await findMembership(db, session.user.id, orgSlug);
  if (!membership) {
    throw new NotFoundError();
  }
  return { session, ...membership };
}

export type OrgContext = Awaited<ReturnType<typeof getOrgMembershipOrThrow>>;

export async function requirePermission(
  orgSlug: string,
  request: PermissionRequest,
): Promise<OrgContext> {
  const context = await getOrgMembershipOrThrow(orgSlug);
  if (!hasPermission(context.member.role, request)) {
    throw new AuthorizationError();
  }
  return context;
}

/** Wraps a handler so it runs only after the organization permission is checked. */
export function withOrgPermission<Input extends { orgSlug: string }, Result>(
  request: PermissionRequest,
  handler: (input: Input, context: OrgContext) => Promise<Result>,
) {
  return async (input: Input): Promise<Result> => {
    const context = await requirePermission(input.orgSlug, request);
    return bindContext({ orgId: context.org.id, userId: context.session.user.id }, () =>
      handler(input, context),
    );
  };
}
