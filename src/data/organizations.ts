import 'server-only';
import { db } from '@/db/client';

import { listUserOrganizations } from './org-queries';
import { requireSession } from './session';

export async function listMyOrganizations() {
  const { user } = await requireSession();
  return listUserOrganizations(db, user.id);
}

export async function getDefaultOrganizationSlug(): Promise<string | null> {
  const { session } = await requireSession();
  const organizations = await listMyOrganizations();
  const active = organizations.find(
    (organization) => organization.id === session.activeOrganizationId,
  );
  return (active ?? organizations[0])?.slug ?? null;
}
