import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { createOrganizationWithOwner } from '@/data/org-queries';
import { createTenantDb } from '@/data/tenant-db';
import { member, user } from '@/db/schema';
import type { MemoryTransport } from '@/libs/email/memory-transport';
import type { TestAuth } from '@/utils/auth';
import { signIn } from '@/utils/auth';

import { memberFactory } from '../factories/org.factory';
import { createUserWithSession } from './auth';
import type { TestDb } from './test-db';

/**
 * Two organizations, one user per role, a platform admin and two outsiders.
 *
 *   org-a: ownerA (owner) · adminA (admin) · memberA (member) + 2 projects
 *   org-b: ownerB (owner)                                  + 1 project
 *   outsider and platformAdmin are members of neither organization.
 *
 * Every person has real cookies (`headers`) so tests can call the real auth/actions.
 */
export const WORLD_ROLES = [
  'ownerA',
  'adminA',
  'memberA',
  'ownerB',
  'outsider',
  'platformAdmin',
] as const;
export type WorldRole = (typeof WORLD_ROLES)[number];

export async function buildWorld(context: {
  db: TestDb;
  auth: TestAuth;
  transport: MemoryTransport;
}) {
  const { db } = context;
  const createPerson = (role: WorldRole) =>
    createUserWithSession(context, `${role.toLowerCase()}-${randomUUID().slice(0, 6)}@example.com`);

  const people = {
    ownerA: await createPerson('ownerA'),
    adminA: await createPerson('adminA'),
    memberA: await createPerson('memberA'),
    ownerB: await createPerson('ownerB'),
    outsider: await createPerson('outsider'),
    platformAdmin: await createPerson('platformAdmin'),
  };

  await db.update(user).set({ role: 'admin' }).where(eq(user.id, people.platformAdmin.id));
  const platformAdminSession = await signIn(context.auth, people.platformAdmin.email);
  people.platformAdmin.headers = platformAdminSession.headers;

  const orgA = await createOrganizationWithOwner(db, {
    name: 'Org A',
    slug: 'org-a',
    ownerId: people.ownerA.id,
  });
  const orgB = await createOrganizationWithOwner(db, {
    name: 'Org B',
    slug: 'org-b',
    ownerId: people.ownerB.id,
  });
  await db
    .insert(member)
    .values([
      memberFactory({ organizationId: orgA.id, userId: people.adminA.id, role: 'admin' }),
      memberFactory({ organizationId: orgA.id, userId: people.memberA.id, role: 'member' }),
    ]);

  const repoA = createTenantDb(db, orgA.id).projects;
  const repoB = createTenantDb(db, orgB.id).projects;
  const projects = {
    a: [
      await repoA.create({ name: 'A one' }, people.ownerA.id),
      await repoA.create({ name: 'A two' }, people.ownerA.id),
    ],
    b: [await repoB.create({ name: 'B secret' }, people.ownerB.id)],
  };

  return { orgA, orgB, people, projects };
}

export type World = Awaited<ReturnType<typeof buildWorld>>;
