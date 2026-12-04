import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';

import { createOrganizationWithOwner } from '@/data/org-queries';
import { invitation, member, user } from '@/db/schema';
import { createAuth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';

import { signIn, signUpAndVerify } from '../../src/utils/auth';
import { createTestDb } from '../utils/test-db';
import type { TestDb } from '../utils/test-db';

let db: TestDb;
let destroy: () => Promise<void>;
let auth: ReturnType<typeof createAuth>;
const transport = new MemoryTransport();
let counter = 0;

const nextEmail = () => {
  counter += 1;
  return `inv${Date.now()}-${counter}@example.com`;
};

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
  auth = createAuth(db);
  setEmailTransport(transport);
}, 30_000);

afterAll(async () => {
  setEmailTransport(undefined);
  await destroy();
});

beforeEach(() => transport.clear());

async function inviteFlow() {
  const ownerEmail = nextEmail();
  const inviteeEmail = nextEmail();
  const strangerEmail = nextEmail();
  await signUpAndVerify(auth, transport, ownerEmail);
  await signUpAndVerify(auth, transport, inviteeEmail);
  await signUpAndVerify(auth, transport, strangerEmail);

  const [owner] = await db.select().from(user).where(eq(user.email, ownerEmail));
  if (!owner) {
    throw new Error('Sign-up should have created the organization owner');
  }

  const org = await createOrganizationWithOwner(db, {
    name: 'Inv Co',
    slug: `inv-${randomUUID().slice(0, 6)}`,
    ownerId: owner.id,
  });
  const ownerDevice = await signIn(auth, ownerEmail);

  await auth.api.createInvitation({
    body: { email: inviteeEmail, role: 'member', organizationId: org.id },
    headers: ownerDevice.headers,
  });
  const [invite] = await db.select().from(invitation).where(eq(invitation.email, inviteeEmail));
  if (!invite) {
    throw new Error('Invitation creation should have created an invitation');
  }

  return {
    invite,
    invitee: await signIn(auth, inviteeEmail),
    org,
    stranger: await signIn(auth, strangerEmail),
  };
}

it('only the invited address can accept', async () => {
  const { invite, stranger } = await inviteFlow();

  await expect(
    auth.api.acceptInvitation({ body: { invitationId: invite.id }, headers: stranger.headers }),
  ).rejects.toThrow();
  const members = await db
    .select()
    .from(member)
    .where(eq(member.organizationId, invite.organizationId));
  expect(members).toHaveLength(1);
}, 15_000);

it('the invited user joins with the invited role', async () => {
  const { invite, invitee } = await inviteFlow();
  await auth.api.acceptInvitation({ body: { invitationId: invite.id }, headers: invitee.headers });

  const members = await db
    .select()
    .from(member)
    .where(eq(member.organizationId, invite.organizationId));
  expect(members.map((item) => item.role).toSorted()).toEqual(['member', 'owner']);
}, 15_000);

it('an expired invitation cannot be accepted', async () => {
  const { invite, invitee } = await inviteFlow();
  await db
    .update(invitation)
    .set({ expiresAt: new Date('2000-01-01T00:00:00.000Z') })
    .where(eq(invitation.id, invite.id));

  await expect(
    auth.api.acceptInvitation({ body: { invitationId: invite.id }, headers: invitee.headers }),
  ).rejects.toThrow();
}, 15_000);

it('a plain member cannot invite people', async () => {
  const { invite, invitee, org } = await inviteFlow();
  await auth.api.acceptInvitation({ body: { invitationId: invite.id }, headers: invitee.headers });

  await expect(
    auth.api.createInvitation({
      body: { email: nextEmail(), role: 'member', organizationId: org.id },
      headers: invitee.headers,
    }),
  ).rejects.toThrow();
}, 15_000);
