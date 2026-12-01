import 'server-only';
import { notFound } from 'next/navigation';

import { db } from '@/db/client';

import { findMembership } from './org-queries';
import { requireSession } from './session';

export async function requireOrgMember(orgSlug: string) {
  const session = await requireSession();
  const membership = await findMembership(db, session.user.id, orgSlug);
  if (!membership) {
    notFound();
  }
  return { session, ...membership };
}
