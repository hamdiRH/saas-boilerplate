import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { invitation, member, organization, user } from '@/db/schema';

import { userFactory } from '../../tests/factories/user.factory';
import { createTestDb } from '../../tests/utils/test-db';
import type { TestDb } from '../../tests/utils/test-db';
import {
  createOrganizationWithOwner,
  createPersonalOrganization,
  deleteSoleMemberOrganizations,
  findInvitationDetails,
  findMembership,
  findBlockingOrganizations,
  listInvitationsForEmail,
  listMembers,
  listPendingInvitations,
  listUserOrganizations,
  uniqueSlug,
} from './org-queries';

let db: TestDb;
let destroy: () => Promise<void>;

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
}, 30_000);
afterAll(() => destroy());

async function newUser() {
  const row = userFactory.build();
  await db.insert(user).values(row);
  return row;
}

describe('personal organizations', () => {
  it('does not leave an organization behind when owner creation fails', async () => {
    const slug = `orphan-${randomUUID().slice(0, 8)}`;
    await expect(
      createOrganizationWithOwner(db, {
        name: 'Orphan candidate',
        slug,
        ownerId: randomUUID(),
      }),
    ).rejects.toThrow();
    expect(await db.select().from(organization).where(eq(organization.slug, slug))).toHaveLength(0);
  });

  it('creates a workspace owned by the user with a unique slug', async () => {
    const firstOwner = await newUser();
    const first = await createPersonalOrganization(db, {
      id: firstOwner.id,
      name: 'Ada',
      email: firstOwner.email,
    });
    const secondOwner = await newUser();
    const second = await createPersonalOrganization(db, {
      id: secondOwner.id,
      name: 'Ada',
      email: secondOwner.email,
    });

    expect(first.slug).toBe('ada');
    expect(second.slug).not.toBe('ada');
    const [ownerMembership] = await db
      .select()
      .from(member)
      .where(eq(member.organizationId, first.id));
    expect(ownerMembership).toMatchObject({ userId: firstOwner.id, role: 'owner' });
  });

  it('never assigns a reserved slug', async () => {
    expect(await uniqueSlug(db, 'admin')).not.toBe('admin');
  });

  it('lists only organizations the user belongs to, with their role', async () => {
    const ada = await newUser();
    const stranger = await newUser();
    const org = await createPersonalOrganization(db, {
      id: ada.id,
      name: 'Lister',
      email: ada.email,
    });
    await createPersonalOrganization(db, {
      id: stranger.id,
      name: 'Other',
      email: stranger.email,
    });

    const mine = await listUserOrganizations(db, ada.id);
    expect(mine.map((item) => item.id)).toEqual([org.id]);
    expect(mine[0]?.role).toBe('owner');
  });

  it('finds memberships only for the matching user and organization slug', async () => {
    const ada = await newUser();
    const eve = await newUser();
    const org = await createPersonalOrganization(db, {
      id: ada.id,
      name: 'Private Co',
      email: ada.email,
    });

    const membership = await findMembership(db, ada.id, org.slug);
    expect(membership?.member.role).toBe('owner');
    expect(await findMembership(db, eve.id, org.slug)).toBeUndefined();
    expect(await findMembership(db, ada.id, 'does-not-exist')).toBeUndefined();
  });

  it('lists member details scoped to one organization', async () => {
    const owner = await newUser();
    const teammate = await newUser();
    const stranger = await newUser();
    const org = await createPersonalOrganization(db, {
      id: owner.id,
      name: 'Members Co',
      email: owner.email,
    });
    await db
      .insert(member)
      .values({ id: randomUUID(), organizationId: org.id, userId: teammate.id, role: 'member' });
    await createPersonalOrganization(db, {
      id: stranger.id,
      name: 'Private Co',
      email: stranger.email,
    });

    const members = await listMembers(db, org.id);

    expect(members).toHaveLength(2);
    expect(members.map((item) => item.email)).toContain(owner.email);
    expect(members.map((item) => item.email)).toContain(teammate.email);
    expect(members.map((item) => item.email)).not.toContain(stranger.email);
    expect(members[0]).toMatchObject({
      memberId: expect.any(String),
      userId: expect.any(String),
      role: expect.any(String),
      joinedAt: expect.any(Date),
    });
  });

  it('lists pending and unexpired email invitations and loads invitation details', async () => {
    const inviter = await newUser();
    const org = await createPersonalOrganization(db, {
      id: inviter.id,
      name: 'Invited Co',
      email: inviter.email,
    });
    const now = new Date();
    const pendingId = randomUUID();
    const expiredId = randomUUID();
    const acceptedId = randomUUID();
    const otherEmailId = randomUUID();

    await db.insert(invitation).values([
      {
        id: pendingId,
        organizationId: org.id,
        email: 'invitee@example.com',
        role: 'member',
        status: 'pending',
        expiresAt: new Date(now.getTime() + 60_000),
        createdAt: new Date(now.getTime() - 1000),
        inviterId: inviter.id,
      },
      {
        id: expiredId,
        organizationId: org.id,
        email: 'invitee@example.com',
        role: 'admin',
        status: 'pending',
        expiresAt: new Date(now.getTime() - 60_000),
        createdAt: new Date(now.getTime() - 2000),
        inviterId: inviter.id,
      },
      {
        id: acceptedId,
        organizationId: org.id,
        email: 'invitee@example.com',
        role: 'member',
        status: 'accepted',
        expiresAt: new Date(now.getTime() + 60_000),
        createdAt: now,
        inviterId: inviter.id,
      },
      {
        id: otherEmailId,
        organizationId: org.id,
        email: 'other@example.com',
        role: 'member',
        status: 'pending',
        expiresAt: new Date(now.getTime() + 60_000),
        createdAt: now,
        inviterId: inviter.id,
      },
    ]);

    const pending = await listPendingInvitations(db, org.id);
    expect(pending.map((item) => item.id)).toEqual([otherEmailId, pendingId, expiredId]);
    const forEmail = await listInvitationsForEmail(db, 'Invitee@Example.com');
    expect(forEmail.map((item) => item.id)).toEqual([pendingId]);
    expect(forEmail[0]).toMatchObject({
      orgName: "Invited Co's workspace",
      inviterName: inviter.name,
    });
    expect(await findInvitationDetails(db, pendingId)).toMatchObject({
      email: 'invitee@example.com',
      orgName: "Invited Co's workspace",
      orgSlug: org.slug,
      inviterName: inviter.name,
    });
  });
});

describe('account-deletion organization rules', () => {
  it('blocks deletion when the user is the sole owner of a shared organization', async () => {
    const owner = await newUser();
    const teammate = await newUser();
    const org = await createOrganizationWithOwner(db, {
      name: 'Team',
      slug: `team-${randomUUID().slice(0, 6)}`,
      ownerId: owner.id,
    });
    await db
      .insert(member)
      .values({ id: randomUUID(), organizationId: org.id, userId: teammate.id, role: 'member' });

    expect(await findBlockingOrganizations(db, owner.id)).toEqual([org.id]);
    expect(await findBlockingOrganizations(db, teammate.id)).toEqual([]);
  });

  it('allows deletion with another owner and removes empty organizations', async () => {
    const firstOwner = await newUser();
    const secondOwner = await newUser();
    const shared = await createOrganizationWithOwner(db, {
      name: 'Shared',
      slug: `shared-${randomUUID().slice(0, 6)}`,
      ownerId: firstOwner.id,
    });
    await db.insert(member).values({
      id: randomUUID(),
      organizationId: shared.id,
      userId: secondOwner.id,
      role: 'owner',
    });
    const solo = await createPersonalOrganization(db, {
      id: firstOwner.id,
      name: 'Solo A',
      email: firstOwner.email,
    });

    expect(await findBlockingOrganizations(db, firstOwner.id)).toEqual([]);

    await deleteSoleMemberOrganizations(db, firstOwner.id);
    expect(await db.select().from(organization).where(eq(organization.id, solo.id))).toHaveLength(
      0,
    );
    expect(await db.select().from(organization).where(eq(organization.id, shared.id))).toHaveLength(
      1,
    );
  });
});
