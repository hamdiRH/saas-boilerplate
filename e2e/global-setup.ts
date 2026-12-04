import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

import { expect } from '@playwright/test';
import type { APIRequestContext, FullConfig } from '@playwright/test';

import { makeAdmin } from './helpers/admin';
import { apiContext, signInApi } from './helpers/api';
import { queryDb } from './helpers/db';
import { waitForEmail } from './helpers/inbox';
import { createUser } from './helpers/users';

export interface Persona {
  email: string;
  password: string;
  state: string;
}

export interface World {
  orgSlug: string;
  orgId: string;
  owner: Persona;
  orgAdmin: Persona;
  member: Persona;
  platformAdmin: Persona;
  project: { id: string; name: string };
}

type NewUser = Awaited<ReturnType<typeof createUser>>;
type PersonaKey = 'owner' | 'orgAdmin' | 'member' | 'platformAdmin';

const PERSONA_KEYS = ['owner', 'orgAdmin', 'member', 'platformAdmin'] as const;
const AUTH_DIR = 'e2e/.auth';

async function createPersona(baseURL: string, name: string): Promise<NewUser> {
  const context = await apiContext(baseURL);
  try {
    return await createUser(context, baseURL, { name });
  } finally {
    await context.dispose();
  }
}

async function signInPersona(baseURL: string, persona: NewUser): Promise<APIRequestContext> {
  const context = await apiContext(baseURL);
  try {
    await signInApi(context, persona.email, persona.password);
    return context;
  } catch (error) {
    await context.dispose();
    throw error;
  }
}

async function savePersona(
  key: PersonaKey,
  person: NewUser,
  session: APIRequestContext,
): Promise<Persona> {
  const state = `${AUTH_DIR}/${key}.json`;
  await session.storageState({ path: state });
  return { email: person.email, password: person.password, state };
}

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  if (typeof baseURL !== 'string') {
    throw new TypeError('Playwright baseURL must be configured');
  }

  mkdirSync(AUTH_DIR, { recursive: true });
  const people: Record<PersonaKey, NewUser> = {
    owner: await createPersona(baseURL, 'E2E User'),
    orgAdmin: await createPersona(baseURL, 'E2E Organization Admin'),
    member: await createPersona(baseURL, 'E2E Member'),
    platformAdmin: await createPersona(baseURL, 'E2E Platform Admin'),
  };
  await makeAdmin(people.platformAdmin.email);

  const sessions = new Map<PersonaKey, APIRequestContext>();
  try {
    for (const key of PERSONA_KEYS) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- PGlite serializes sign-ins.
      sessions.set(key, await signInPersona(baseURL, people[key]));
    }

    const getSession = (key: PersonaKey) => {
      const session = sessions.get(key);
      if (!session) {
        throw new Error(`Global setup did not create a session for ${key}`);
      }
      return session;
    };

    const [org] = await queryDb<{ id: string; slug: string }>(
      `select o.id, o.slug from organization o
         join member m on m.organization_id = o.id join "user" u on u.id = m.user_id
        where u.email = $1 and m.role = 'owner'`,
      [people.owner.email],
    );
    if (!org) {
      throw new Error('The owner should have a personal organization');
    }

    for (const key of ['orgAdmin', 'member'] as const) {
      const since = Date.now();
      // oxlint-disable-next-line eslint/no-await-in-loop -- Keep invitations and email capture ordered.
      const invite = await getSession('owner').post('/api/auth/organization/invite-member', {
        data: { email: people[key].email, role: 'member', organizationId: org.id },
      });
      expect(invite.ok(), `invite ${key}`).toBeTruthy();

      // oxlint-disable-next-line eslint/no-await-in-loop -- Read each invite before creating the next.
      const mail = await waitForEmail(people[key].email, { since });
      const invitationLink = mail.links.find((link) =>
        new URL(link).pathname.includes('/accept-invitation/'),
      );
      const invitationPath = invitationLink ? new URL(invitationLink).pathname : undefined;
      const invitationId = invitationPath?.slice(invitationPath.lastIndexOf('/') + 1);
      if (!invitationId) {
        throw new Error(`Invitation link for ${key} did not include an invitation ID`);
      }

      // oxlint-disable-next-line eslint/no-await-in-loop -- Accept each invitation before continuing.
      const accepted = await getSession(key).post('/api/auth/organization/accept-invitation', {
        data: { invitationId },
      });
      expect(accepted.ok(), `accept ${key}`).toBeTruthy();
    }

    const [adminMember] = await queryDb<{ id: string }>(
      `select m.id from member m join "user" u on u.id = m.user_id
        where u.email = $1 and m.organization_id = $2`,
      [people.orgAdmin.email, org.id],
    );
    if (!adminMember) {
      throw new Error('The organization admin should have joined the owner organization');
    }

    const promoted = await sessions
      .get('owner')
      ?.post('/api/auth/organization/update-member-role', {
        data: { memberId: adminMember.id, role: 'admin', organizationId: org.id },
      });
    expect(promoted?.ok(), 'promote to admin').toBeTruthy();

    const projectId = randomUUID();
    await queryDb(
      `insert into project (id, organization_id, name, status)
       values ($1, $2, 'Launch plan', 'active') on conflict (id) do nothing`,
      [projectId, org.id],
    );

    const world: World = {
      orgSlug: org.slug,
      orgId: org.id,
      owner: await savePersona('owner', people.owner, getSession('owner')),
      orgAdmin: await savePersona('orgAdmin', people.orgAdmin, getSession('orgAdmin')),
      member: await savePersona('member', people.member, getSession('member')),
      platformAdmin: await savePersona(
        'platformAdmin',
        people.platformAdmin,
        getSession('platformAdmin'),
      ),
      project: { id: projectId, name: 'Launch plan' },
    };
    writeFileSync(`${AUTH_DIR}/world.json`, JSON.stringify(world, null, 2));
  } finally {
    await Promise.all([...sessions.values()].map((session) => session.dispose()));
  }
}
