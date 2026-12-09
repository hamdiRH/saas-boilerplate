import { count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { auditLog, invitation, member, organization, project, session, user } from '@/db/schema';

import type { TestDb } from '../../tests/utils/test-db';
import { createTestDb } from '../../tests/utils/test-db';
import { FULL_SEED_ACCOUNTS, seedFull } from './seed-full';

let db: TestDb;
let destroy: () => Promise<void>;

const hashPassword = (password: string): Promise<string> =>
  Promise.resolve(`hashed:${password.length}`);

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
}, 30_000);
afterAll(() => destroy());

it('is idempotent and covers every account, role and edge case', async () => {
  await seedFull(db, { hashPassword });
  const first = {
    audit: await db.select({ value: count() }).from(auditLog),
    invitations: await db.select({ value: count() }).from(invitation),
    members: await db.select({ value: count() }).from(member),
    orgs: await db.select({ value: count() }).from(organization),
    projects: await db.select({ value: count() }).from(project),
    sessions: await db.select({ value: count() }).from(session),
    users: await db.select({ value: count() }).from(user),
  };
  await seedFull(db, { hashPassword });
  const second = {
    audit: await db.select({ value: count() }).from(auditLog),
    invitations: await db.select({ value: count() }).from(invitation),
    members: await db.select({ value: count() }).from(member),
    orgs: await db.select({ value: count() }).from(organization),
    projects: await db.select({ value: count() }).from(project),
    sessions: await db.select({ value: count() }).from(session),
    users: await db.select({ value: count() }).from(user),
  };
  expect(second).toEqual(first);

  const rows = await db.select({ email: user.email }).from(user);
  const emails = new Set(rows.map((row) => row.email));
  for (const account of FULL_SEED_ACCOUNTS) {
    expect(emails.has(account.email), account.email).toBe(true);
  }
  expect(first.users[0]?.value).toBeGreaterThan(50);
  expect(first.orgs[0]?.value).toBe(6);

  const [demoOrg] = await db.select().from(organization).where(eq(organization.slug, 'demo'));
  const demoProjects = await db
    .select()
    .from(project)
    .where(eq(project.organizationId, demoOrg?.id ?? ''));
  expect(demoProjects.length).toBeGreaterThan(20);
  expect(demoProjects.some((row) => row.status === 'archived')).toBe(true);

  const [unverified] = await db.select().from(user).where(eq(user.email, 'unverified@example.com'));
  expect(unverified?.emailVerified).toBe(false);
  const [banned] = await db.select().from(user).where(eq(user.email, 'banned@example.com'));
  expect(banned?.banned).toBe(true);
});
