import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  account,
  auditLog,
  invitation,
  member,
  organization,
  project,
  session,
  user,
} from '@/db/schema';

import { userFactory } from '../../tests/factories/user.factory';
import { createTestDb } from '../../tests/utils/test-db';
import type { TestDb } from '../../tests/utils/test-db';
import {
  auditActionCounts,
  invitationStatusCounts,
  memberCountBefore,
  memberJoinsPerDay,
  organizationsPerDay,
  platformTotals,
  recentOrgAudit,
  recentOrgInvitations,
  recentOrgJoins,
  recentPlatformAudit,
  signInMethodCounts,
  signupsPerDay,
  topOrganizations,
  usersBefore,
} from './analytics-queries';
import { createOrganizationWithOwner } from './org-queries';
import { createTenantDb } from './tenant-db';

let db: TestDb;
let destroy: () => Promise<void>;

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
}, 30_000);
afterAll(() => destroy());

const total = (rows: { value: number }[]) => rows.reduce((sum, row) => sum + row.value, 0);

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

async function newUser(overrides: Partial<typeof user.$inferInsert> = {}) {
  const row = { ...userFactory.build(), ...overrides };
  await db.insert(user).values(row);
  return row;
}

async function newOrg(name: string) {
  const owner = await newUser();
  const org = await createOrganizationWithOwner(db, {
    name,
    ownerId: owner.id,
    slug: `${name.toLowerCase().replaceAll(' ', '-')}-${randomUUID().slice(0, 8)}`,
  });
  return { org, owner };
}

describe('organization analytics', () => {
  it('buckets member joins per UTC day and counts the baseline before the window', async () => {
    const { org } = await newOrg('Buckets');
    const early = await newUser();
    const recent = await newUser();
    await db.insert(member).values([
      {
        id: randomUUID(),
        organizationId: org.id,
        userId: early.id,
        role: 'member',
        createdAt: daysAgo(60),
      },
      {
        id: randomUUID(),
        organizationId: org.id,
        userId: recent.id,
        role: 'member',
        createdAt: daysAgo(2),
      },
    ]);
    const since = daysAgo(30);

    const rows = await memberJoinsPerDay(db, org.id, since);
    expect(rows.reduce((sum, row) => sum + row.value, 0)).toBe(2);
    expect(rows.every((row) => /^\d{4}-\d{2}-\d{2}$/u.test(row.day))).toBe(true);
    expect(await memberCountBefore(db, org.id, since)).toBe(1);
  });

  it('never leaks another organization', async () => {
    const a = await newOrg('Tenant One');
    const b = await newOrg('Tenant Two');
    expect(await memberJoinsPerDay(db, a.org.id, daysAgo(30))).toHaveLength(1);
    const aJoins = await recentOrgJoins(db, a.org.id, 10);
    const bJoins = await recentOrgJoins(db, b.org.id, 10);
    expect(bJoins.map((row) => row.id)).not.toContain(aJoins[0]?.id);
  });

  it('groups invitations by status and lists the latest first', async () => {
    const { org, owner } = await newOrg('Invites');
    const base = { organizationId: org.id, inviterId: owner.id, expiresAt: daysAgo(-7) };
    await db.insert(invitation).values([
      {
        ...base,
        id: randomUUID(),
        email: 'a@example.com',
        status: 'pending',
        createdAt: daysAgo(3),
      },
      {
        ...base,
        id: randomUUID(),
        email: 'b@example.com',
        status: 'pending',
        createdAt: daysAgo(1),
      },
      {
        ...base,
        id: randomUUID(),
        email: 'c@example.com',
        status: 'accepted',
        createdAt: daysAgo(2),
      },
      {
        ...base,
        id: randomUUID(),
        email: 'd@example.com',
        status: 'canceled',
        createdAt: daysAgo(4),
      },
    ]);

    expect(await invitationStatusCounts(db, org.id)).toEqual({
      accepted: 1,
      canceled: 1,
      pending: 2,
      rejected: 0,
    });
    const recent = await recentOrgInvitations(db, org.id, 2);
    expect(recent.map((row) => row.email)).toEqual(['b@example.com', 'c@example.com']);
    expect(recent[0]?.inviter).toBe(owner.name);
  });

  it('reads only audit rows for the organization, newest first, with the actor name', async () => {
    const { org, owner } = await newOrg('Audited');
    const other = await newOrg('Other audited');
    await db.insert(auditLog).values([
      {
        id: randomUUID(),
        organizationId: org.id,
        actorUserId: owner.id,
        action: 'org.ownership_transfer',
        createdAt: daysAgo(2),
      },
      {
        id: randomUUID(),
        organizationId: org.id,
        actorUserId: owner.id,
        action: 'org.delete',
        createdAt: daysAgo(1),
      },
      {
        id: randomUUID(),
        organizationId: other.org.id,
        actorUserId: other.owner.id,
        action: 'org.delete',
      },
    ]);
    const rows = await recentOrgAudit(db, org.id, 10);
    expect(rows.map((row) => row.action)).toEqual(['org.delete', 'org.ownership_transfer']);
    expect(rows[0]?.actor).toBe(owner.name);
  });
});

describe('tenant project analytics', () => {
  it('counts statuses, buckets creation days and joins the creator', async () => {
    const { org, owner } = await newOrg('Projects');
    const other = await newOrg('Projects other');
    await db.insert(project).values([
      {
        id: randomUUID(),
        organizationId: org.id,
        name: 'One',
        status: 'active',
        createdBy: owner.id,
        createdAt: daysAgo(40),
      },
      {
        id: randomUUID(),
        organizationId: org.id,
        name: 'Two',
        status: 'active',
        createdBy: owner.id,
        createdAt: daysAgo(1),
      },
      {
        id: randomUUID(),
        organizationId: org.id,
        name: 'Three',
        status: 'archived',
        createdBy: null,
        createdAt: daysAgo(2),
      },
      { id: randomUUID(), organizationId: other.org.id, name: 'Foreign', status: 'archived' },
    ]);
    const tenant = createTenantDb(db, org.id);
    const since = daysAgo(30);

    expect(await tenant.projects.statusCounts()).toEqual({ active: 2, archived: 1 });
    expect(await tenant.projects.countBefore(since)).toBe(1);
    const perDay = await tenant.projects.createdPerDay(since);
    expect(perDay.reduce((sum, row) => sum + row.value, 0)).toBe(2);
    const recent = await tenant.projects.recent(2);
    expect(recent.map((row) => row.name)).toEqual(['Two', 'Three']);
    expect(recent[0]?.creator).toBe(owner.name);
    expect(recent[1]?.creator).toBeNull();
  });

  it('filters the list by status', async () => {
    const { org } = await newOrg('Filtered');
    await db.insert(project).values([
      { id: randomUUID(), organizationId: org.id, name: 'Live', status: 'active' },
      { id: randomUUID(), organizationId: org.id, name: 'Old', status: 'archived' },
    ]);
    const tenant = createTenantDb(db, org.id);
    const archived = await tenant.projects.list({ status: 'archived' });
    expect(archived.items.map((row) => row.name)).toEqual(['Old']);
    const all = await tenant.projects.list({});
    expect(all.total).toBe(2);
    const searched = await tenant.projects.list({ status: 'active', search: 'li' });
    expect(searched.total).toBe(1);
  });
});

describe('platform analytics', () => {
  it('totals users, bans, admins, verification, 2FA, active sessions and organizations', async () => {
    const before = await platformTotals(db);
    const admin = await newUser({ role: 'admin', twoFactorEnabled: true });
    await newUser({ banned: true, emailVerified: false });
    await db.insert(session).values([
      { id: randomUUID(), token: randomUUID(), userId: admin.id, expiresAt: daysAgo(-1) },
      { id: randomUUID(), token: randomUUID(), userId: admin.id, expiresAt: daysAgo(1) },
    ]);
    await newOrg('Counted');
    const after = await platformTotals(db);

    expect(after.totalUsers - before.totalUsers).toBe(3);
    expect(after.admins - before.admins).toBe(1);
    expect(after.banned - before.banned).toBe(1);
    expect(after.twoFactor - before.twoFactor).toBe(1);
    expect(after.verified - before.verified).toBe(2);
    expect(after.sessions - before.sessions).toBe(1);
    expect(after.organizations - before.organizations).toBe(1);
  });

  it('buckets signups and organizations, and counts users before a date', async () => {
    const since = daysAgo(30);
    const startUsers = await usersBefore(db, since);
    const startSignups = total(await signupsPerDay(db, since));
    const startOrgs = total(await organizationsPerDay(db, since));
    await newUser({ createdAt: daysAgo(90) });
    await newUser({ createdAt: daysAgo(3) });
    await db.insert(organization).values({
      id: randomUUID(),
      name: 'Old',
      slug: `old-${randomUUID()}`,
      createdAt: daysAgo(80),
    });

    expect(await usersBefore(db, since)).toBe(startUsers + 1);
    expect(total(await signupsPerDay(db, since))).toBe(startSignups + 1);
    expect(total(await organizationsPerDay(db, since))).toBe(startOrgs);
  });

  it('counts sign-in methods, ranks organizations and tallies audit actions', async () => {
    const person = await newUser();
    await db.insert(account).values([
      { id: randomUUID(), accountId: 'a', providerId: 'github-test', userId: person.id },
      { id: randomUUID(), accountId: 'b', providerId: 'github-test', userId: person.id },
    ]);
    const methods = await signInMethodCounts(db);
    expect(methods.find((row) => row.provider === 'github-test')?.total).toBe(2);

    const big = await newOrg('Biggest');
    const extra = await newUser();
    await db
      .insert(member)
      .values({ id: randomUUID(), organizationId: big.org.id, userId: extra.id, role: 'member' });
    const top = await topOrganizations(db, 1);
    expect(top).toHaveLength(1);
    expect(top[0]?.members).toBeGreaterThanOrEqual(2);

    await db.insert(auditLog).values([
      { id: randomUUID(), actorUserId: person.id, action: 'user.ban' },
      { id: randomUUID(), actorUserId: person.id, action: 'user.ban' },
      { id: randomUUID(), actorUserId: person.id, action: 'user.unban', createdAt: daysAgo(90) },
    ]);
    const counts = await auditActionCounts(db, daysAgo(30));
    expect(counts.find((row) => row.action === 'user.ban')?.total).toBeGreaterThanOrEqual(2);
    expect(counts.find((row) => row.action === 'user.unban')).toBeUndefined();
    expect(await recentPlatformAudit(db, 1)).toHaveLength(1);
  });
});
