import 'server-only';
import { db } from '@/db/client';

import { listInvitationsForEmail, listUserOrganizations } from './org-queries';
import { requireSession } from './session';

export async function listMyOrganizations() {
  const { user } = await requireSession();
  return listUserOrganizations(db, user.id);
}

export async function listMyInvitations() {
  const { user } = await requireSession();
  return listInvitationsForEmail(db, user.email);
}

export async function getDefaultOrganizationSlug(): Promise<string | null> {
  const { session } = await requireSession();
  const organizations = await listMyOrganizations();
  const active = organizations.find(
    (organization) => organization.id === session.activeOrganizationId,
  );
  return (active ?? organizations[0])?.slug ?? null;
}
