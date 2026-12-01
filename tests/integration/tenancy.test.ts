import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createOrganizationWithOwner, findMembership } from '@/data/org-queries';
import { createTenantDb } from '@/data/tenant-db';
import { member, project, user } from '@/db/schema';
import { hasPermission } from '@/libs/permissions';

import { userFactory } from '../factories/user.factory';
import { createTestDb } from '../utils/test-db';
import type { TestDb } from '../utils/test-db';

let db: TestDb;
let destroy: () => Promise<void>;

interface World {
  a: {
    orgId: string;
    slug: string;
    owner: string;
    admin: string;
    member: string;
    projectIds: string[];
  };
  b: { orgId: string; slug: string; owner: string; projectIds: string[] };
  outsider: string;
}

let world: World;
const foreignProjectCases = [
  { index: 0, label: 'active project' },
  { index: 1, label: 'archived project' },
  { index: 2, label: 'described project' },
  { index: 3, label: 'another project' },
] as const;

async function newUser() {
  const row = userFactory.build();
  await db.insert(user).values(row);
  return row.id;
}

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());

  const [ownerA, adminA, memberA, ownerB, outsider] = await Promise.all([
    newUser(),
    newUser(),
    newUser(),
    newUser(),
    newUser(),
  ]);
  const orgA = await createOrganizationWithOwner(db, {
    name: 'Org A',
    slug: 'org-a',
    ownerId: ownerA,
  });
  const orgB = await createOrganizationWithOwner(db, {
    name: 'Org B',
    slug: 'org-b',
    ownerId: ownerB,
  });
  await db.insert(member).values([
    { id: randomUUID(), organizationId: orgA.id, userId: adminA, role: 'admin' },
    { id: randomUUID(), organizationId: orgA.id, userId: memberA, role: 'member' },
  ]);

  const repoA = createTenantDb(db, orgA.id).projects;
  const repoB = createTenantDb(db, orgB.id).projects;
  const a1 = await repoA.create({ name: 'A one' }, ownerA);
  const a2 = await repoA.create({ name: 'A two' }, ownerA);
  const bProjects = [
    await repoB.create({ name: 'B secret' }, ownerB),
    await repoB.create({ name: 'B archived', status: 'archived' }, ownerB),
    await repoB.create({ description: 'Private project', name: 'B described' }, ownerB),
    await repoB.create({ name: 'B another' }, ownerB),
  ];

  world = {
    a: {
      orgId: orgA.id,
      slug: 'org-a',
      owner: ownerA,
      admin: adminA,
      member: memberA,
      projectIds: [a1.id, a2.id],
    },
    b: {
      orgId: orgB.id,
      slug: 'org-b',
      owner: ownerB,
      projectIds: bProjects.map((item) => item.id),
    },
    outsider,
  };
}, 60_000);

afterAll(() => destroy());

describe('tenantDb: a repository can never leave its tenant', () => {
  it('list() returns only the tenant’s rows', async () => {
    const { items, total } = await createTenantDb(db, world.a.orgId).projects.list();
    expect(items.map((item) => item.id).toSorted()).toEqual([...world.a.projectIds].toSorted());
    expect(total).toBe(2);
  });

  it.each(foreignProjectCases)('get() hides a tenant B $label', async ({ index }) => {
    const repoA = createTenantDb(db, world.a.orgId).projects;
    const foreignId = world.b.projectIds[index];
    if (!foreignId) {
      throw new Error('The requested foreign project should exist');
    }

    expect(await repoA.get(foreignId)).toBeUndefined();
  });

  it('get() treats a missing id the same as a foreign id', async () => {
    const repoA = createTenantDb(db, world.a.orgId).projects;
    expect(await repoA.get('does-not-exist')).toBeUndefined();
  });

  it('update() and delete() of another tenant’s id change NOTHING', async () => {
    const repoA = createTenantDb(db, world.a.orgId).projects;
    const [victim] = world.b.projectIds;
    if (!victim) {
      throw new Error('Org B should have a project');
    }

    expect(await repoA.update(victim, { name: 'hacked' })).toBeUndefined();
    expect(await repoA.delete(victim)).toBe(false);

    const [still] = await db.select().from(project).where(eq(project.id, victim));
    expect(still?.name).toBe('B secret');
  });

  it('create() always stamps the repository’s tenant, whatever the input says', async () => {
    const repoA = createTenantDb(db, world.a.orgId).projects;
    const forgedPayload = { name: 'forged', organizationId: world.b.orgId };
    const row = await repoA.create(forgedPayload, world.a.owner);
    expect(row.organizationId).toBe(world.a.orgId);
  });

  it('search never crosses tenants either', async () => {
    const { items } = await createTenantDb(db, world.a.orgId).projects.list({ search: 'secret' });
    expect(items).toHaveLength(0);
  });
});

describe('membership', () => {
  it('only members resolve; outsiders and foreign tenants resolve to nothing', async () => {
    const ownerMembership = await findMembership(db, world.a.owner, world.a.slug);
    const memberMembership = await findMembership(db, world.a.member, world.a.slug);
    expect(ownerMembership?.member.role).toBe('owner');
    expect(memberMembership?.member.role).toBe('member');
    expect(await findMembership(db, world.a.owner, world.b.slug)).toBeUndefined();
    expect(await findMembership(db, world.outsider, world.a.slug)).toBeUndefined();
  });

  it('roles resolve to the expected permissions', async () => {
    const roleOf = async (userId: string) => {
      const membership = await findMembership(db, userId, world.a.slug);
      return membership?.member.role;
    };

    expect(hasPermission(await roleOf(world.a.owner), { organization: ['delete'] })).toBe(true);
    expect(hasPermission(await roleOf(world.a.admin), { organization: ['delete'] })).toBe(false);
    expect(hasPermission(await roleOf(world.a.member), { project: ['delete'] })).toBe(false);
  });
});

describe('these tests have teeth (mutation proof)', () => {
  it('an unscoped repository would leak another tenant’s project', async () => {
    const leakyGet = async (id: string) => {
      const rows = await db.select().from(project).where(eq(project.id, id));
      return rows[0];
    };
    const [foreignId] = world.b.projectIds;
    if (!foreignId) {
      throw new Error('Org B should have a project');
    }

    const leaked = await leakyGet(foreignId);
    const scopedRepo = createTenantDb(db, world.a.orgId).projects;
    const scopedResult = await scopedRepo.get(foreignId);
    expect(leaked?.name).toBe('B secret');
    expect(scopedResult).toBeUndefined();
  });
});
