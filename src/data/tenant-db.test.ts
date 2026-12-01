import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { project, user } from '@/db/schema';

import { createTestDb } from '../../tests/utils/test-db';
import type { TestDb } from '../../tests/utils/test-db';
import { createOrganizationWithOwner } from './org-queries';
import { createTenantDb } from './tenant-db';

let db: TestDb;
let destroy: () => Promise<void>;

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
}, 30_000);
afterAll(() => destroy());

async function createTenants() {
  const ownerA = {
    email: `tenant-a-${randomUUID()}@example.com`,
    emailVerified: true,
    id: randomUUID(),
    name: 'Tenant A',
  };
  const ownerB = {
    email: `tenant-b-${randomUUID()}@example.com`,
    emailVerified: true,
    id: randomUUID(),
    name: 'Tenant B',
  };
  await db.insert(user).values([ownerA, ownerB]);
  const orgA = await createOrganizationWithOwner(db, {
    name: 'Tenant A',
    ownerId: ownerA.id,
    slug: `tenant-a-${randomUUID().slice(0, 8)}`,
  });
  const orgB = await createOrganizationWithOwner(db, {
    name: 'Tenant B',
    ownerId: ownerB.id,
    slug: `tenant-b-${randomUUID().slice(0, 8)}`,
  });
  return { orgA, orgB, ownerA, ownerB };
}

describe('tenant-scoped project repositories', () => {
  it('lists, counts, and searches only within its organization', async () => {
    const { orgA, orgB, ownerA, ownerB } = await createTenants();
    const tenantA = createTenantDb(db, orgA.id);
    const tenantB = createTenantDb(db, orgB.id);

    const projectA = await tenantA.projects.create({ name: 'Design handoff' }, ownerA.id);
    await tenantB.projects.create({ name: 'Build_100% plan' }, ownerB.id);
    await tenantB.projects.create({ name: 'BuildX100X plan' }, ownerB.id);

    const result = await tenantA.projects.list();
    expect(result.items.map((item) => item.id)).toEqual([projectA.id]);
    expect(result.total).toBe(1);
    const underscoreSearch = await tenantB.projects.list({ search: '_' });
    const percentSearch = await tenantB.projects.list({ search: '%' });
    expect(underscoreSearch.items.map((item) => item.name)).toEqual(['Build_100% plan']);
    expect(percentSearch.items.map((item) => item.name)).toEqual(['Build_100% plan']);
  });

  it('cannot read, update, or delete another organization project', async () => {
    const { orgA, orgB, ownerB } = await createTenants();
    const tenantA = createTenantDb(db, orgA.id);
    const tenantB = createTenantDb(db, orgB.id);
    const privateProject = await tenantB.projects.create({ name: 'Private' }, ownerB.id);

    expect(await tenantA.projects.get(privateProject.id)).toBeUndefined();
    expect(await tenantA.projects.update(privateProject.id, { name: 'Changed' })).toBeUndefined();
    expect(await tenantA.projects.delete(privateProject.id)).toBe(false);
    expect(await tenantB.projects.get(privateProject.id)).toMatchObject({ name: 'Private' });
  });

  it('creates projects in its own organization and supports updates and deletes', async () => {
    const { orgA, ownerA } = await createTenants();
    const tenant = createTenantDb(db, orgA.id);
    const created = await tenant.projects.create(
      { description: 'Initial notes', name: 'Launch plan' },
      ownerA.id,
    );

    expect(created).toMatchObject({
      createdBy: ownerA.id,
      description: 'Initial notes',
      organizationId: orgA.id,
      status: 'active',
    });

    const updated = await tenant.projects.update(created.id, {
      name: 'Updated launch plan',
      status: 'archived',
    });
    expect(updated).toMatchObject({ name: 'Updated launch plan', status: 'archived' });
    expect(await tenant.projects.delete(created.id)).toBe(true);
    expect(await db.select().from(project).where(eq(project.id, created.id))).toHaveLength(0);
  });
});
