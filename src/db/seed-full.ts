import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';

import { auditLog, invitation, member, project, pushSubscription, session, user } from './schema';
import { DEMO_PASSWORD, ensureOrg, ensureUser, seed } from './seed';
import type { DbLike } from './types';

const DAY = 86_400_000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

export const FULL_SEED_ACCOUNTS = [
  { email: 'admin@example.com', note: 'Platform admin (role admin): /admin, ban, impersonate' },
  { email: 'demo@example.com', note: 'Owner of Demo workspace (3 pages of projects)' },
  { email: 'teammate@example.com', note: 'Plain member of Demo workspace' },
  { email: 'other@example.com', note: 'Owner of Other Co (tenant isolation)' },
  { email: 'manager@example.com', note: 'Org admin of Demo workspace and Acme Corp' },
  { email: 'multi@example.com', note: 'Member of 4 organizations (org switcher)' },
  { email: 'noorg@example.com', note: 'No organization at all (empty onboarding)' },
  { email: 'unverified@example.com', note: 'Email NOT verified' },
  { email: 'banned@example.com', note: 'Permanently banned' },
  { email: 'tempban@example.com', note: 'Banned until tomorrow' },
  { email: 'expiredban@example.com', note: 'Ban already expired' },
  { email: 'unicode@example.com', note: 'Name with accents, CJK and emoji' },
] as const;

const BULK_USERS = 45;

type Org = Awaited<ReturnType<typeof ensureOrg>>;

async function setUserFlags(
  database: DbLike,
  id: string,
  flags: Partial<typeof user.$inferInsert>,
) {
  await database.update(user).set(flags).where(eq(user.id, id));
}

async function ensureMember(database: DbLike, org: Org, userId: string, role: string) {
  await database
    .insert(member)
    .values({ id: randomUUID(), organizationId: org.id, userId, role })
    .onConflictDoNothing();
}

async function ensureProjects(
  database: DbLike,
  org: Org,
  createdBy: string,
  items: { name: string; description?: string; status?: 'active' | 'archived'; ageDays?: number }[],
) {
  const existing = await database
    .select({ name: project.name })
    .from(project)
    .where(eq(project.organizationId, org.id));
  const known = new Set(existing.map((row) => row.name));
  const fresh = items.filter((item) => !known.has(item.name));
  if (fresh.length === 0) {
    return;
  }
  await database.insert(project).values(
    fresh.map((item) => {
      const createdAt = new Date(Date.now() - (item.ageDays ?? 1) * DAY);
      return {
        createdAt,
        createdBy,
        description: item.description ?? null,
        id: randomUUID(),
        name: item.name,
        organizationId: org.id,
        status: item.status ?? 'active',
        updatedAt: createdAt,
      };
    }),
  );
}

async function ensureInvitation(
  database: DbLike,
  org: Org,
  inviterId: string,
  input: { email: string; role: string; status: string; expiresAt: Date },
) {
  const [existing] = await database
    .select({ id: invitation.id })
    .from(invitation)
    .where(and(eq(invitation.organizationId, org.id), eq(invitation.email, input.email)));
  if (!existing) {
    await database
      .insert(invitation)
      .values({ id: randomUUID(), inviterId, organizationId: org.id, ...input });
  }
}

const BULK_PROJECT_NAMES = Array.from(
  { length: 22 },
  (_, index) => `Pagination project ${String(index + 1).padStart(2, '0')}`,
);

/**
 * Everything `seed()` creates plus data for every screen and edge case of the app.
 * Idempotent, like `seed()`. Only run it against a LOCAL database.
 */
export async function seedFull(
  database: DbLike,
  options: { hashPassword: (password: string) => Promise<string> },
) {
  await seed(database, options);
  const hash = await options.hashPassword(DEMO_PASSWORD);
  const person = (email: string, name: string, role?: string) =>
    ensureUser(database, hash, { email, name, role });

  const idOf = async (email: string) => {
    const [row] = await database.select({ id: user.id }).from(user).where(eq(user.email, email));
    if (!row) {
      throw new Error(`Base seed did not create ${email}`);
    }
    return row.id;
  };
  const adminId = await idOf('admin@example.com');
  const demoId = await idOf('demo@example.com');
  const otherId = await idOf('other@example.com');
  const teammateId = await idOf('teammate@example.com');

  const managerId = await person('manager@example.com', 'Morgan Manager');
  const multiId = await person('multi@example.com', 'Maya Multi-Org');
  await person('noorg@example.com', 'Nora NoOrg');
  const unverifiedId = await person('unverified@example.com', 'Uma Unverified');
  const bannedId = await person('banned@example.com', 'Bruno Banned');
  const tempBanId = await person('tempban@example.com', 'Tessa TempBan');
  const expiredBanId = await person('expiredban@example.com', 'Eli ExpiredBan');
  await person('unicode@example.com', 'Zoë Müller-Åström 李雷 🚀');

  await setUserFlags(database, unverifiedId, { emailVerified: false });
  await setUserFlags(database, bannedId, {
    banned: true,
    banReason: 'Spam signups',
    banExpires: null,
  });
  await setUserFlags(database, tempBanId, {
    banned: true,
    banReason: 'Abuse report under review',
    banExpires: daysFromNow(1),
  });
  await setUserFlags(database, expiredBanId, {
    banned: true,
    banReason: 'Old warning',
    banExpires: daysFromNow(-3),
  });

  const bulkIds = await Promise.all(
    Array.from({ length: BULK_USERS }, (_, index) => {
      const n = String(index + 1).padStart(2, '0');
      return person(`user${n}@example.com`, `Load Tester ${n}`);
    }),
  );
  await Promise.all(
    bulkIds.map((id, index) =>
      setUserFlags(database, id, {
        createdAt: new Date(Date.now() - (index + 3) * DAY),
        emailVerified: index % 7 !== 0,
      }),
    ),
  );

  const demoOrg = await ensureOrg(database, 'demo', 'Demo workspace', demoId);
  const otherOrg = await ensureOrg(database, 'other-co', 'Other Co', otherId);
  const acme = await ensureOrg(database, 'acme-corp', 'Acme Corp', multiId);
  await ensureOrg(database, 'empty-co', 'Empty Co (no projects)', managerId);
  const duo = await ensureOrg(database, 'twin-owners', 'Twin Owners Ltd', demoId);
  const globex = await ensureOrg(database, 'globex', 'Globex', otherId);

  await ensureMember(database, demoOrg, managerId, 'admin');
  await ensureMember(database, acme, managerId, 'admin');
  await ensureMember(database, acme, demoId, 'member');
  await ensureMember(database, acme, teammateId, 'member');
  await ensureMember(database, duo, teammateId, 'owner');
  await ensureMember(database, globex, multiId, 'member');
  await ensureMember(database, otherOrg, multiId, 'admin');
  await ensureMember(database, demoOrg, multiId, 'member');
  await Promise.all(
    bulkIds
      .slice(0, 12)
      .map((id, index) => ensureMember(database, acme, id, index % 4 === 0 ? 'admin' : 'member')),
  );

  await ensureProjects(database, demoOrg, demoId, [
    ...BULK_PROJECT_NAMES.map((name, index) => ({
      ageDays: index + 2,
      description: index % 3 === 0 ? `Description for ${name}` : undefined,
      name,
      status: index % 5 === 0 ? ('archived' as const) : ('active' as const),
    })),
    {
      name: 'A very long project name that keeps going to check that the layout truncates or wraps it properly in lists and headers',
      ageDays: 30,
    },
    {
      name: '<script>alert("xss")</script>',
      description: '<img src=x onerror=alert(1)>',
      ageDays: 31,
    },
    { name: 'Émojis 🎉 and ünïcödé 日本語', description: 'Unicode description ✅', ageDays: 32 },
    {
      name: 'Archived legacy site',
      description: 'Kept for reference',
      status: 'archived',
      ageDays: 90,
    },
  ]);
  await ensureProjects(database, acme, multiId, [
    { name: 'Acme rocket', description: 'Roadrunner problem', ageDays: 5 },
    { name: 'Acme anvil', status: 'archived', ageDays: 40 },
    { name: 'Acme magnet', ageDays: 9 },
  ]);
  await ensureProjects(database, duo, demoId, [{ name: 'Joint venture', ageDays: 2 }]);
  await ensureProjects(database, globex, otherId, [{ name: 'Globex secret plan', ageDays: 3 }]);

  await ensureInvitation(database, demoOrg, demoId, {
    email: 'invitee.pending@example.com',
    expiresAt: daysFromNow(6),
    role: 'member',
    status: 'pending',
  });
  await ensureInvitation(database, demoOrg, demoId, {
    email: 'invitee.admin@example.com',
    expiresAt: daysFromNow(2),
    role: 'admin',
    status: 'pending',
  });
  await ensureInvitation(database, demoOrg, demoId, {
    email: 'invitee.expired@example.com',
    expiresAt: daysFromNow(-2),
    role: 'member',
    status: 'pending',
  });
  await ensureInvitation(database, demoOrg, demoId, {
    email: 'invitee.rejected@example.com',
    expiresAt: daysFromNow(5),
    role: 'member',
    status: 'rejected',
  });
  await ensureInvitation(database, demoOrg, demoId, {
    email: 'invitee.canceled@example.com',
    expiresAt: daysFromNow(5),
    role: 'member',
    status: 'canceled',
  });
  await ensureInvitation(database, acme, multiId, {
    email: 'noorg@example.com',
    expiresAt: daysFromNow(7),
    role: 'member',
    status: 'pending',
  });

  await database
    .insert(session)
    .values(
      [
        {
          key: 'demo-chrome',
          owner: demoId,
          agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0',
          ip: '203.0.113.10',
          age: 1,
        },
        {
          key: 'demo-iphone',
          owner: demoId,
          agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1',
          ip: '198.51.100.7',
          age: 3,
        },
        {
          key: 'demo-firefox',
          owner: demoId,
          agent: 'Mozilla/5.0 (X11; Linux) Gecko/20100101 Firefox/131.0',
          ip: '192.0.2.44',
          age: 6,
        },
        {
          key: 'admin-chrome',
          owner: adminId,
          agent: 'Mozilla/5.0 (Macintosh) Chrome/130.0',
          ip: '203.0.113.99',
          age: 1,
        },
      ].map((item) => ({
        createdAt: new Date(Date.now() - item.age * DAY),
        expiresAt: daysFromNow(7 - item.age),
        id: `seed-session-${item.key}`,
        ipAddress: item.ip,
        token: `seed-session-token-${item.key}`,
        updatedAt: new Date(),
        userAgent: item.agent,
        userId: item.owner,
      })),
    )
    .onConflictDoNothing();

  await database
    .insert(pushSubscription)
    .values(
      [
        {
          id: 'seed-push-1',
          endpoint: 'https://push.example.test/seed/demo-laptop',
          agent: 'Chrome on Windows',
          expires: null,
        },
        {
          id: 'seed-push-2',
          endpoint: 'https://push.example.test/seed/demo-phone',
          agent: 'Safari on iPhone',
          expires: null,
        },
        {
          id: 'seed-push-3',
          endpoint: 'https://push.example.test/seed/demo-expired',
          agent: 'Old Android',
          expires: daysFromNow(-10),
        },
      ].map((item) => ({
        auth: 'seed-auth-secret',
        endpoint: item.endpoint,
        expiresAt: item.expires,
        id: item.id,
        p256dh: 'seed-p256dh-key',
        userAgent: item.agent,
        userId: demoId,
      })),
    )
    .onConflictDoNothing();

  const audit = [
    {
      action: 'user.ban',
      actor: adminId,
      target: bannedId,
      meta: { reason: 'Spam signups' },
      age: 9,
    },
    {
      action: 'user.ban',
      actor: adminId,
      target: tempBanId,
      meta: { reason: 'Abuse report under review', expiresInDays: 1 },
      age: 1,
    },
    { action: 'user.unban', actor: adminId, target: expiredBanId, meta: {}, age: 4 },
    {
      action: 'user.role_change',
      actor: adminId,
      target: managerId,
      meta: { from: 'user', to: 'admin' },
      age: 6,
    },
    { action: 'user.sessions_revoke', actor: adminId, target: demoId, meta: { count: 2 }, age: 2 },
    { action: 'impersonation.start', actor: adminId, target: demoId, meta: {}, age: 1 },
    {
      action: 'impersonation.stop',
      actor: adminId,
      target: demoId,
      meta: { durationMinutes: 4 },
      age: 1,
    },
    {
      action: 'org.ownership_transfer',
      actor: demoId,
      target: duo.id,
      meta: { to: 'teammate@example.com' },
      age: 12,
      org: duo.id,
    },
    {
      action: 'org.delete',
      actor: otherId,
      target: 'deleted-org-id',
      meta: { slug: 'old-co' },
      age: 20,
      org: 'deleted-org-id',
    },
  ];
  await database
    .insert(auditLog)
    .values(
      audit.map((item, index) => ({
        action: item.action,
        actorUserId: item.actor,
        createdAt: new Date(Date.now() - item.age * DAY),
        id: `seed-audit-${String(index + 1).padStart(2, '0')}`,
        impersonatorId: item.action.startsWith('impersonation') ? item.actor : null,
        ip: '203.0.113.5',
        metadata: item.meta,
        organizationId: item.org ?? null,
        targetId: item.target,
        targetType: item.action.startsWith('org') ? 'organization' : 'user',
      })),
    )
    .onConflictDoNothing();
}
