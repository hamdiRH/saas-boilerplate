import { randomUUID } from 'node:crypto';

import { and, desc, eq, gt, inArray } from 'drizzle-orm';

import { invitation, member, organization, user } from '@/db/schema';
import type { DbLike } from '@/db/types';
import { hasRole } from '@/libs/org-members';
import { isReservedSlug, slugify } from '@/libs/slug';

const suffix = () => randomUUID().slice(0, 8);

export async function createOrganizationWithOwner(
  database: DbLike,
  input: { name: string; slug: string; ownerId: string },
) {
  const id = randomUUID();
  await database.transaction(async (transaction) => {
    await transaction.insert(organization).values({ id, name: input.name, slug: input.slug });
    await transaction
      .insert(member)
      .values({ id: randomUUID(), organizationId: id, userId: input.ownerId, role: 'owner' });
  });
  return { id, name: input.name, slug: input.slug };
}

/** Returns a valid, unreserved slug, adding a short random suffix when needed. */
export async function uniqueSlug(database: DbLike, base: string): Promise<string> {
  const root = slugify(base) || 'workspace';
  const candidates = [
    root,
    ...Array.from({ length: 16 }, () => `${root.slice(0, 31)}-${suffix()}`),
  ];
  const existing = await database
    .select({ slug: organization.slug })
    .from(organization)
    .where(inArray(organization.slug, candidates));
  const taken = new Set(existing.map((row) => row.slug));
  const available = candidates.find(
    (candidate) => candidate.length >= 3 && !isReservedSlug(candidate) && !taken.has(candidate),
  );
  if (!available) {
    throw new Error('Unable to allocate a unique organization slug');
  }
  return available;
}

export async function createPersonalOrganization(
  database: DbLike,
  account: { id: string; name: string; email: string },
) {
  const label = account.name.trim() || account.email.split('@')[0] || 'workspace';
  return createOrganizationWithOwner(database, {
    name: `${label}'s workspace`,
    slug: await uniqueSlug(database, label),
    ownerId: account.id,
  });
}

export function listUserOrganizations(database: DbLike, userId: string) {
  return database
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      role: member.role,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(organization.name);
}

interface Membership {
  org: { id: string; name: string; slug: string };
  member: { id: string; role: string };
}

export async function findMembership(
  database: DbLike,
  userId: string,
  slug: string,
): Promise<Membership | undefined> {
  const [row] = await database
    .select({
      orgId: organization.id,
      orgName: organization.name,
      orgSlug: organization.slug,
      memberId: member.id,
      role: member.role,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.userId, userId), eq(organization.slug, slug)));

  if (!row) {
    return undefined;
  }
  return {
    org: { id: row.orgId, name: row.orgName, slug: row.orgSlug },
    member: { id: row.memberId, role: row.role },
  };
}

export function listMembers(database: DbLike, organizationId: string) {
  return database
    .select({
      memberId: member.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: member.role,
      joinedAt: member.createdAt,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, organizationId))
    .orderBy(member.createdAt);
}

export function listPendingInvitations(database: DbLike, organizationId: string) {
  return database
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(and(eq(invitation.organizationId, organizationId), eq(invitation.status, 'pending')))
    .orderBy(desc(invitation.createdAt));
}

export function listInvitationsForEmail(database: DbLike, email: string) {
  return database
    .select({
      id: invitation.id,
      role: invitation.role,
      orgName: organization.name,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(
      and(
        eq(invitation.email, email.toLowerCase()),
        eq(invitation.status, 'pending'),
        gt(invitation.expiresAt, new Date()),
      ),
    );
}

export async function findInvitationDetails(database: DbLike, id: string) {
  const [row] = await database
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      orgName: organization.name,
      orgSlug: organization.slug,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(eq(invitation.id, id));
  return row;
}

export async function findBlockingOrganizations(
  database: DbLike,
  userId: string,
): Promise<string[]> {
  const owned = await database
    .select({ organizationId: member.organizationId, role: member.role })
    .from(member)
    .where(eq(member.userId, userId));

  const blocking = await Promise.all(
    owned
      .filter((item) => hasRole(item.role, 'owner'))
      .map(async (row) => {
        const members = await database
          .select({ userId: member.userId, role: member.role })
          .from(member)
          .where(eq(member.organizationId, row.organizationId));
        const otherOwners = members.filter(
          (item) => item.userId !== userId && hasRole(item.role, 'owner'),
        );
        return members.length > 1 && otherOwners.length === 0 ? row.organizationId : undefined;
      }),
  );
  return blocking.filter(
    (organizationId): organizationId is string => organizationId !== undefined,
  );
}

export async function deleteSoleMemberOrganizations(
  database: DbLike,
  userId: string,
): Promise<void> {
  const mine = await database
    .select({ organizationId: member.organizationId })
    .from(member)
    .where(eq(member.userId, userId));

  await Promise.all(
    mine.map(async ({ organizationId }) => {
      const members = await database
        .select({ id: member.id })
        .from(member)
        .where(eq(member.organizationId, organizationId));
      if (members.length === 1) {
        await database.delete(organization).where(eq(organization.id, organizationId));
      }
    }),
  );
}
