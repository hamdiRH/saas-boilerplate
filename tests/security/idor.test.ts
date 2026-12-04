import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { revokeSession } from '@/actions/account';
import { removeMember } from '@/actions/organization';
import { createProject, deleteProject, updateProject } from '@/actions/projects';
import { db as mockedDb } from '@/db/client';
import { invitation, member, project } from '@/db/schema';
import { auth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';
import type { ActionResult } from '@/utils/action';

import type { TestDb } from '../utils/test-db';
import { buildWorld } from '../utils/world';
import type { World } from '../utils/world';
import { actor, testDb } from './mocks';

vi.mock('next/headers', async () => {
  const mocks = await import('./mocks');
  return mocks.nextHeadersModule();
});
vi.mock('next/navigation', async () => {
  const mocks = await import('./mocks');
  return mocks.nextNavigationModule();
});
vi.mock('next-intl/server', async () => {
  const mocks = await import('./mocks');
  return mocks.nextIntlServerModule();
});
vi.mock('@/i18n/navigation', async () => {
  const mocks = await import('./mocks');
  return mocks.intlNavigationModule();
});
vi.mock('@/db/client', async () => {
  const mocks = await import('./mocks');
  return mocks.testDbModule();
});

const db = mockedDb as unknown as TestDb;
const transport = new MemoryTransport();
let world: World;

beforeAll(async () => {
  setEmailTransport(transport);
  world = await buildWorld({ db, auth, transport });
}, 180_000);

afterAll(async () => {
  setEmailTransport(undefined);
  await testDb.destroy();
});

const as = (who: keyof World['people']) => {
  actor.headers = world.people[who].headers;
};

const code = (result: ActionResult<unknown>) => (result.ok ? 'ok' : result.error.code);

describe('cross-tenant identifiers', () => {
  it('cannot update or delete another organization’s project, and the row remains unchanged', async () => {
    as('ownerA');
    const [foreign] = world.projects.b;
    if (!foreign) {
      throw new Error('Org B should have a project');
    }

    expect(
      code(
        await updateProject({
          orgSlug: 'org-a',
          id: foreign.id,
          name: 'hacked',
          description: '',
          status: 'active',
        }),
      ),
    ).toBe('NOT_FOUND');
    expect(code(await deleteProject({ orgSlug: 'org-a', id: foreign.id }))).toBe('NOT_FOUND');

    const [row] = await db.select().from(project).where(eq(project.id, foreign.id));
    expect(row?.name).toBe('B secret');
  });

  it('cannot remove a member of another organization by guessing the member id', async () => {
    as('ownerA');
    const [foreignOwner] = await db
      .select()
      .from(member)
      .where(eq(member.userId, world.people.ownerB.id));

    if (!foreignOwner) {
      throw new Error('Org B owner membership should exist');
    }
    expect(code(await removeMember({ orgSlug: 'org-a', memberId: foreignOwner.id }))).toBe(
      'NOT_FOUND',
    );
    expect(await db.select().from(member).where(eq(member.id, foreignOwner.id))).toHaveLength(1);
  });

  it('cannot revoke another user’s session', async () => {
    const victimSession = await auth.api.getSession({
      headers: world.people.ownerA.headers,
      query: { disableCookieCache: true },
    });
    if (!victimSession) {
      throw new Error('Owner A should have an active session');
    }

    as('memberA');
    expect(code(await revokeSession({ sessionId: victimSession.session.id }))).toBe('NOT_FOUND');
    expect(
      await auth.api.getSession({
        headers: world.people.ownerA.headers,
        query: { disableCookieCache: true },
      }),
    ).not.toBeNull();
  });

  it('cannot cancel another organization’s invitation', async () => {
    await auth.api.createInvitation({
      body: {
        email: 'target@example.com',
        organizationId: world.orgB.id,
        role: 'member',
      },
      headers: world.people.ownerB.headers,
    });
    const [pending] = await db
      .select()
      .from(invitation)
      .where(eq(invitation.organizationId, world.orgB.id));
    if (!pending) {
      throw new Error('The invitation should have been created');
    }

    await expect(
      auth.api.cancelInvitation({
        body: { invitationId: pending.id },
        headers: world.people.ownerA.headers,
      }),
    ).rejects.toThrow();

    const [still] = await db.select().from(invitation).where(eq(invitation.id, pending.id));
    expect(still?.status).toBe('pending');
  });
});

describe('mass assignment', () => {
  it('ignores client-supplied tenant, id, and author fields when creating a project', async () => {
    as('ownerA');
    const result = await createProject({
      orgSlug: 'org-a',
      name: 'forged',
      description: '',
      status: 'active',
      organizationId: world.orgB.id,
      id: 'forged-id',
      createdBy: world.people.ownerB.id,
    });

    expect(result.ok).toBe(true);
    const [row] = await db.select().from(project).where(eq(project.name, 'forged'));
    expect(row?.organizationId).toBe(world.orgA.id);
    expect(row?.id).not.toBe('forged-id');
    expect(row?.createdBy).toBe(world.people.ownerA.id);
  });

  it('does not allow prototype pollution through a hostile JSON body', async () => {
    as('ownerA');
    const hostile: unknown = JSON.parse(
      '{"orgSlug":"org-a","name":"proto","description":"","status":"active","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}',
    );
    await createProject(hostile);
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});

const HOSTILE = [
  "'; DROP TABLE project; --",
  "x' OR '1'='1",
  '<script>alert(1)</script>',
  '../../etc/passwd',
  `\${process.env.BETTER_AUTH_SECRET}`,
  '\u0000',
  'a\u0000b',
  '\u202Eevil',
  '🙂'.repeat(50),
  'x'.repeat(100_000),
  ' ',
  '',
];

describe('hostile input never becomes a server error', () => {
  it.each(HOSTILE.map((value) => [JSON.stringify(value).slice(0, 40), value]))(
    'project name %s',
    async (_label, value) => {
      as('ownerA');
      const result = await createProject({
        orgSlug: 'org-a',
        name: value,
        description: '',
        status: 'active',
      });

      expect(['ok', 'VALIDATION_ERROR']).toContain(code(result));
    },
  );

  it('stores SQL-looking text literally and leaves the table intact', async () => {
    as('ownerA');
    const evil = "'; DROP TABLE project; --";
    const result = await createProject({
      orgSlug: 'org-a',
      name: evil,
      description: '',
      status: 'active',
    });
    expect(result.ok).toBe(true);

    const [row] = await db.select().from(project).where(eq(project.name, evil));
    expect(row?.name).toBe(evil);
    const projects = await db.select().from(project);
    expect(projects.length).toBeGreaterThan(3);
  });
});

describe('authentication does not reveal whether an email exists', () => {
  it('returns the same sign-in error for an unknown email and a wrong password', async () => {
    const wrongPassword = await auth.api
      .signInEmail({
        body: { email: world.people.ownerA.email, password: 'definitely-wrong-123' },
      })
      .catch((error: { body?: { code?: string } }) => error.body?.code);
    const unknownEmail = await auth.api
      .signInEmail({
        body: { email: 'nobody-at-all@example.com', password: 'definitely-wrong-123' },
      })
      .catch((error: { body?: { code?: string } }) => error.body?.code);

    expect(wrongPassword).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect(unknownEmail).toBe(wrongPassword);
  });

  it('answers password-reset requests identically for known and unknown emails', async () => {
    const known = await auth.api.requestPasswordReset({
      body: { email: world.people.ownerA.email, redirectTo: '/reset-password' },
    });
    const unknown = await auth.api.requestPasswordReset({
      body: { email: 'nobody-at-all@example.com', redirectTo: '/reset-password' },
    });
    expect(unknown).toEqual(known);
  });
});
