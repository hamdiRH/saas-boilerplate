import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { changePassword, revokeOtherSessions, revokeSession } from '@/actions/account';
import {
  banUser,
  revokeUserSessions,
  setUserRole,
  startImpersonation,
  stopImpersonation,
  unbanUser,
} from '@/actions/admin';
import {
  deleteOrganization,
  removeMember,
  transferOwnership,
  updateMemberRole,
} from '@/actions/organization';
import { createProject, deleteProject, updateProject } from '@/actions/projects';
import { sendTestPush, subscribePush, unsubscribePush } from '@/actions/push';
import { getAdminOrThrow } from '@/data/admin';
import { createTenantDb } from '@/data/tenant-db';
import { db as mockedDb } from '@/db/client';
import { user } from '@/db/schema';
import { auth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';
import type { ActionResult } from '@/utils/action';

import { userFactory } from '../factories/user.factory';
import type { TestDb } from '../utils/test-db';
import { buildWorld } from '../utils/world';
import type { World } from '../utils/world';
import { ACTION_REGISTRY } from './action-registry';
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

type Outcome = 'ok' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR';
const ACTORS = [
  'anon',
  'outsider',
  'ownerB',
  'memberA',
  'adminA',
  'ownerA',
  'platformAdmin',
] as const;
type Actor = (typeof ACTORS)[number];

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

const headersFor = (who: Actor) => (who === 'anon' ? new Headers() : world.people[who].headers);
const classify = (result: ActionResult<unknown>): Outcome =>
  result.ok ? 'ok' : (result.error.code as Outcome);

async function freshProject() {
  const {
    orgA: { id: orgId },
    people: {
      ownerA: { id: ownerId },
    },
  } = world;
  const { projects } = createTenantDb(db, orgId);
  const project = await projects.create({ name: 'tmp' }, ownerId);
  return project.id;
}

async function freshUser() {
  const row = userFactory.build();
  await db.insert(user).values(row);
  return row.id;
}

const orgScoped = (member: Outcome, admin: Outcome, owner: Outcome): Record<Actor, Outcome> => ({
  anon: 'UNAUTHENTICATED',
  outsider: 'NOT_FOUND',
  ownerB: 'NOT_FOUND',
  platformAdmin: 'NOT_FOUND',
  memberA: member,
  adminA: admin,
  ownerA: owner,
});

const platformOnly = (platformAdmin: Outcome): Record<Actor, Outcome> => ({
  anon: 'UNAUTHENTICATED',
  outsider: 'FORBIDDEN',
  ownerB: 'FORBIDDEN',
  memberA: 'FORBIDDEN',
  adminA: 'FORBIDDEN',
  ownerA: 'FORBIDDEN',
  platformAdmin,
});

const signedIn = (outcome: Outcome): Record<Actor, Outcome> => ({
  anon: 'UNAUTHENTICATED',
  outsider: outcome,
  ownerB: outcome,
  memberA: outcome,
  adminA: outcome,
  ownerA: outcome,
  platformAdmin: outcome,
});

interface Case {
  actors?: readonly Actor[];
  input: () => Promise<unknown> | unknown;
  call: (input: unknown) => Promise<ActionResult<unknown>>;
  expected: Record<Actor, Outcome>;
}

const ORG = 'org-a';
const PUSH_SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/subscription',
  keys: { auth: 'auth-key', p256dh: 'public-key' },
};

const CASES: Record<string, Case> = {
  createProject: {
    input: () => ({ orgSlug: ORG, name: 'Matrix', description: '', status: 'active' }),
    call: createProject,
    expected: orgScoped('ok', 'ok', 'ok'),
  },
  updateProject: {
    input: async () => ({
      orgSlug: ORG,
      id: await freshProject(),
      name: 'Renamed',
      description: '',
      status: 'active',
    }),
    call: updateProject,
    expected: orgScoped('ok', 'ok', 'ok'),
  },
  deleteProject: {
    input: async () => ({ orgSlug: ORG, id: await freshProject() }),
    call: deleteProject,
    expected: orgScoped('FORBIDDEN', 'ok', 'ok'),
  },
  deleteOrganization: {
    input: () => ({ orgSlug: ORG, confirm: 'not the name' }),
    call: deleteOrganization,
    expected: orgScoped('FORBIDDEN', 'FORBIDDEN', 'VALIDATION_ERROR'),
  },
  updateMemberRole: {
    input: () => ({ orgSlug: ORG, memberId: 'no-such-member', role: 'member' }),
    call: updateMemberRole,
    expected: orgScoped('FORBIDDEN', 'NOT_FOUND', 'NOT_FOUND'),
  },
  removeMember: {
    input: () => ({ orgSlug: ORG, memberId: 'no-such-member' }),
    call: removeMember,
    expected: orgScoped('FORBIDDEN', 'NOT_FOUND', 'NOT_FOUND'),
  },
  transferOwnership: {
    input: () => ({ orgSlug: ORG, memberId: 'no-such-member' }),
    call: transferOwnership,
    expected: orgScoped('FORBIDDEN', 'FORBIDDEN', 'NOT_FOUND'),
  },

  banUser: {
    input: async () => ({ userId: await freshUser() }),
    call: banUser,
    expected: platformOnly('ok'),
  },
  unbanUser: {
    input: async () => ({ userId: await freshUser() }),
    call: unbanUser,
    expected: platformOnly('ok'),
  },
  revokeUserSessions: {
    input: async () => ({ userId: await freshUser() }),
    call: revokeUserSessions,
    expected: platformOnly('ok'),
  },
  setUserRole: {
    input: async () => ({ userId: await freshUser(), role: 'user' }),
    call: setUserRole,
    expected: platformOnly('ok'),
  },
  startImpersonation: {
    actors: ACTORS.filter((who) => who !== 'platformAdmin'),
    input: async () => ({ userId: await freshUser() }),
    call: startImpersonation,
    expected: platformOnly('FORBIDDEN'),
  },
  stopImpersonation: {
    input: () => ({}),
    call: () => stopImpersonation(),
    expected: signedIn('FORBIDDEN'),
  },

  changePassword: {
    input: () => ({
      currentPassword: 'not-my-password',
      newPassword: 'Str0ng-Passw0rd-New1',
      confirmPassword: 'Str0ng-Passw0rd-New1',
      revokeOtherSessions: false,
    }),
    call: changePassword,
    expected: signedIn('VALIDATION_ERROR'),
  },
  revokeSession: {
    input: () => ({ sessionId: 'someone-elses-session' }),
    call: revokeSession,
    expected: signedIn('NOT_FOUND'),
  },
  revokeOtherSessions: {
    input: () => ({}),
    call: () => revokeOtherSessions(),
    expected: signedIn('ok'),
  },

  subscribePush: {
    input: () => PUSH_SUBSCRIPTION,
    call: subscribePush,
    expected: signedIn('NOT_FOUND'),
  },
  unsubscribePush: {
    input: () => ({ endpoint: PUSH_SUBSCRIPTION.endpoint }),
    call: unsubscribePush,
    expected: signedIn('ok'),
  },
  sendTestPush: {
    input: () => ({}),
    call: sendTestPush,
    expected: signedIn('NOT_FOUND'),
  },
};

describe('the matrix covers exactly what the registry says it covers', () => {
  it('has a case for every matrix action and no others', () => {
    const declared = Object.entries(ACTION_REGISTRY)
      .filter(([, coverage]) => coverage.kind === 'matrix')
      .map(([name]) => name)
      .toSorted();
    expect(Object.keys(CASES).toSorted()).toEqual(declared);
  });
});

describe('the platform-admin guard', () => {
  it.each(ACTORS)('handles %s', async (who) => {
    actor.headers = headersFor(who);

    if (who === 'platformAdmin') {
      await expect(getAdminOrThrow()).resolves.toMatchObject({
        user: { id: world.people.platformAdmin.id },
      });
      return;
    }

    const code = who === 'anon' ? 'UNAUTHENTICATED' : 'FORBIDDEN';
    await expect(getAdminOrThrow()).rejects.toMatchObject({ code });
  });
});

for (const [name, testCase] of Object.entries(CASES)) {
  const coverage = ACTION_REGISTRY[name];
  const requirement = coverage?.kind === 'matrix' ? coverage.requirement : '?';

  describe(`${name} (${requirement})`, () => {
    const actors = testCase.actors ?? ACTORS;

    it.each(actors)('%s', async (who) => {
      actor.headers = headersFor(who);
      const result = await testCase.call(await testCase.input());
      expect(classify(result), `${name} as ${who}: ${JSON.stringify(result)}`).toBe(
        testCase.expected[who],
      );
    });
  });
}
