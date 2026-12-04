import 'server-only';
import { db } from '@/db/client';

import {
  findInvitationDetails,
  listInvitationsForEmail,
  listMembers,
  listPendingInvitations,
  listUserOrganizations,
} from './org-queries';
import { requireSession } from './session';

export async function listMyOrganizations() {
  const { user } = await requireSession();
  return listUserOrganizations(db, user.id);
}

export async function listMyInvitations() {
  const { user } = await requireSession();
  return listInvitationsForEmail(db, user.email);
}

export function getPendingInvitations(organizationId: string) {
  return listPendingInvitations(db, organizationId);
}

export function getMembers(organizationId: string) {
  return listMembers(db, organizationId);
}

export function getInvitationDetails(invitationId: string) {
  return findInvitationDetails(db, invitationId);
}

export async function getDefaultOrganizationSlug(): Promise<string | null> {
  const { session } = await requireSession();
  const organizations = await listMyOrganizations();
  const active = organizations.find(
    (organization) => organization.id === session.activeOrganizationId,
  );
  return (active ?? organizations[0])?.slug ?? null;
}
