import { randomUUID } from 'node:crypto';

import { eq, inArray } from 'drizzle-orm';

import { member, organization } from '@/db/schema';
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
