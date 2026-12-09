import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';

import { createOrganizationWithOwner } from '@/data/org-queries';

import { isLocalUrl, localDatabaseUrl } from './pool-config';
import { account, member, organization, project, user } from './schema';
import type { DbLike } from './types';

export const DEMO_PASSWORD = 'Demo-Password-123';
export const DEMO_USER = {
  email: 'demo@example.com',
  name: 'Demo User',
  password: DEMO_PASSWORD,
} as const;

const PEOPLE = {
  admin: { email: 'admin@example.com', name: 'Ada Admin', role: 'admin' },
  demo: { email: DEMO_USER.email, name: DEMO_USER.name },
  teammate: { email: 'teammate@example.com', name: 'Taylor Teammate' },
  other: { email: 'other@example.com', name: 'Olivia Other' },
} as const;

interface SeedOptions {
  hashPassword: (password: string) => Promise<string>;
}

export async function ensureUser(
  database: DbLike,
  hash: string,
  person: { email: string; name: string; role?: string },
) {
  const [existing] = await database
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, person.email));
  const id = existing?.id ?? randomUUID();

  if (!existing) {
    await database.insert(user).values({
      email: person.email,
      emailVerified: true,
      id,
      name: person.name,
      role: person.role ?? 'user',
    });
  } else if (person.role) {
    await database.update(user).set({ role: person.role }).where(eq(user.id, id));
  }

  const [credential] = await database
    .select({ id: account.id, password: account.password })
    .from(account)
    .where(and(eq(account.userId, id), eq(account.providerId, 'credential')));
  if (!credential) {
    await database.insert(account).values({
      accountId: id,
      id: randomUUID(),
      password: hash,
      providerId: 'credential',
      userId: id,
    });
  } else if (!credential.password) {
    await database.update(account).set({ password: hash }).where(eq(account.id, credential.id));
  }
  return id;
}

export async function ensureOrg(database: DbLike, slug: string, name: string, ownerId: string) {
  const [existing] = await database.select().from(organization).where(eq(organization.slug, slug));
  return existing ?? createOrganizationWithOwner(database, { name, slug, ownerId });
}

/** Idempotent: safe to run any number of times. */
export async function seed(database: DbLike, { hashPassword }: SeedOptions) {
  const hash = await hashPassword(DEMO_PASSWORD);
  await ensureUser(database, hash, PEOPLE.admin);
  const demoId = await ensureUser(database, hash, PEOPLE.demo);
  const teammateId = await ensureUser(database, hash, PEOPLE.teammate);
  const otherId = await ensureUser(database, hash, PEOPLE.other);

  const demoOrg = await ensureOrg(database, 'demo', 'Demo workspace', demoId);
  const otherOrg = await ensureOrg(database, 'other-co', 'Other Co', otherId);

  const [membership] = await database
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.userId, teammateId), eq(member.organizationId, demoOrg.id)));
  if (!membership) {
    await database
      .insert(member)
      .values({ id: randomUUID(), organizationId: demoOrg.id, userId: teammateId, role: 'member' });
  }

  const seedProjects = async (org: typeof demoOrg | typeof otherOrg, names: string[]) => {
    const existing = await database
      .select({ name: project.name })
      .from(project)
      .where(eq(project.organizationId, org.id));
    const existingNames = new Set(existing.map((row) => row.name));
    await Promise.all(
      names
        .filter((name) => !existingNames.has(name))
        .map((name) =>
          database
            .insert(project)
            .values({ id: randomUUID(), organizationId: org.id, name, createdBy: demoId }),
        ),
    );
  };

  await Promise.all([
    seedProjects(demoOrg, ['Website redesign', 'Mobile app', 'Quarterly report']),
    seedProjects(otherOrg, ['Secret project', 'Acquisition plan']),
  ]);
}

/**
 * The demo user has a PUBLIC password, so seeding is only allowed against a local database.
 * Scripts run with NODE_ENV unset, so checking NODE_ENV alone would not protect a remote DATABASE_URL.
 */
export function isSeedAllowed({
  nodeEnv,
  databaseUrl,
  port,
}: {
  nodeEnv: string | undefined;
  databaseUrl: string | undefined;
  port?: number;
}): boolean {
  if (nodeEnv === 'production') {
    return false;
  }
  return isLocalUrl(databaseUrl ?? localDatabaseUrl(port));
}
