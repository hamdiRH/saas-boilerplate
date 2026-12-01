import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReauthRequiredError } from '@/libs/errors';

import {
  leaveOrganization,
  removeMember,
  transferOwnership,
  updateMemberRole,
} from './organization';

const {
  audit,
  findMembership,
  getMembers,
  getSessionOrThrow,
  headers,
  leaveOrganizationApi,
  removeMemberApi,
  requireFreshSession,
  updateMemberRoleApi,
} = vi.hoisted(() => ({
  audit: vi.fn(),
  findMembership: vi.fn(),
  getMembers: vi.fn(),
  getSessionOrThrow: vi.fn(),
  headers: vi.fn(),
  leaveOrganizationApi: vi.fn(),
  removeMemberApi: vi.fn(),
  requireFreshSession: vi.fn(),
  updateMemberRoleApi: vi.fn(),
}));

vi.mock('next/headers', () => ({ headers }));
vi.mock('@/data/org-queries', () => ({ findMembership }));
vi.mock('@/db/client', () => ({ db: {} }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/i18n/navigation', () => ({
  redirect: (target: unknown) => {
    throw new Error(`REDIRECT:${JSON.stringify(target)}`);
  },
}));
vi.mock('next-intl/server', () => ({ getLocale: () => Promise.resolve('en') }));
vi.mock('@/data/organizations', () => ({ getMembers }));
vi.mock('@/data/audit', () => ({ audit }));
vi.mock('@/data/session', () => ({ getSessionOrThrow, requireFreshSession }));
vi.mock('@/libs/auth', () => ({
  auth: {
    api: {
      leaveOrganization: leaveOrganizationApi,
      removeMember: removeMemberApi,
      updateMemberRole: updateMemberRoleApi,
    },
  },
}));

function setActor(role: string) {
  getSessionOrThrow.mockResolvedValue({
    session: { activeOrganizationId: 'org-id' },
    user: { id: 'actor-user-id', emailVerified: true },
  });
  findMembership.mockResolvedValue({
    org: { id: 'org-id', name: 'Acme Inc.', slug: 'acme' },
    member: { id: 'actor-member-id', role },
  });
}

function setMembers(targetRole = 'member') {
  getMembers.mockResolvedValue([
    {
      memberId: 'actor-member-id',
      userId: 'actor-user-id',
      name: 'Actor',
      email: 'actor@example.com',
      role: 'owner',
      joinedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      memberId: 'target-member-id',
      userId: 'target-user-id',
      name: 'Target',
      email: 'target@example.com',
      role: targetRole,
      joinedAt: new Date('2026-01-02T00:00:00.000Z'),
    },
  ]);
}

beforeEach(() => {
  vi.clearAllMocks();
  setActor('owner');
  setMembers();
  headers.mockResolvedValue(new Headers());
  requireFreshSession.mockResolvedValue({});
  audit.mockResolvedValue(undefined);
  updateMemberRoleApi.mockResolvedValue({ success: true });
  removeMemberApi.mockResolvedValue({ success: true });
  leaveOrganizationApi.mockResolvedValue({ success: true });
});

describe('member management actions', () => {
  it('updates a manageable member role', async () => {
    const result = await updateMemberRole({
      orgSlug: 'acme',
      memberId: 'target-member-id',
      role: 'admin',
    });

    expect(result).toEqual({ data: { updated: true }, ok: true });
    expect(updateMemberRoleApi).toHaveBeenCalledWith({
      body: { memberId: 'target-member-id', organizationId: 'org-id', role: 'admin' },
      headers: expect.any(Headers),
    });
  });

  it('does not allow role changes that the actor cannot assign', async () => {
    setActor('admin');

    const result = await updateMemberRole({
      orgSlug: 'acme',
      memberId: 'target-member-id',
      role: 'admin',
    });

    expect(result).toMatchObject({
      error: { code: 'FORBIDDEN', messageKey: 'org.errors.notAllowed' },
      ok: false,
    });
    expect(updateMemberRoleApi).not.toHaveBeenCalled();
  });

  it('does not accept owner as a role-change target', async () => {
    const result = await updateMemberRole({
      orgSlug: 'acme',
      memberId: 'target-member-id',
      role: 'owner',
    });

    expect(result).toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
      ok: false,
    });
    expect(findMembership).not.toHaveBeenCalled();
  });

  it('does not let an owner leave when that would leave no owners', async () => {
    const result = await leaveOrganization({ orgSlug: 'acme' });

    expect(result).toMatchObject({
      error: { code: 'CONFLICT', messageKey: 'org.errors.lastOwner' },
      ok: false,
    });
    expect(leaveOrganizationApi).not.toHaveBeenCalled();
  });

  it('does not let a member remove themself through the admin action', async () => {
    const result = await removeMember({ orgSlug: 'acme', memberId: 'actor-member-id' });

    expect(result).toMatchObject({
      error: { code: 'FORBIDDEN', messageKey: 'org.errors.notAllowed' },
      ok: false,
    });
    expect(removeMemberApi).not.toHaveBeenCalled();
  });

  it('removes a manageable member from the current organization', async () => {
    const result = await removeMember({ orgSlug: 'acme', memberId: 'target-member-id' });

    expect(result).toEqual({ data: { removed: true }, ok: true });
    expect(removeMemberApi).toHaveBeenCalledWith({
      body: { memberIdOrEmail: 'target-member-id', organizationId: 'org-id' },
      headers: expect.any(Headers),
    });
  });

  it('transfers ownership by promoting the target before demoting the actor', async () => {
    const result = await transferOwnership({ orgSlug: 'acme', memberId: 'target-member-id' });

    expect(result).toEqual({ data: { transferred: true }, ok: true });
    expect(updateMemberRoleApi).toHaveBeenNthCalledWith(1, {
      body: { memberId: 'target-member-id', organizationId: 'org-id', role: 'owner' },
      headers: expect.any(Headers),
    });
    expect(updateMemberRoleApi).toHaveBeenNthCalledWith(2, {
      body: { memberId: 'actor-member-id', organizationId: 'org-id', role: 'admin' },
      headers: expect.any(Headers),
    });
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: 'org.ownership_transfer',
        organizationId: 'org-id',
        targetId: 'target-member-id',
      }),
    );
  });

  it('requires a fresh session before ownership transfer', async () => {
    requireFreshSession.mockRejectedValue(new ReauthRequiredError());

    const result = await transferOwnership({ orgSlug: 'acme', memberId: 'target-member-id' });

    expect(result).toMatchObject({ error: { code: 'REAUTH_REQUIRED' }, ok: false });
    expect(updateMemberRoleApi).not.toHaveBeenCalled();
  });

  it('allows a non-owner member to leave', async () => {
    setActor('member');
    const members = await getMembers('org-id');
    getMembers.mockResolvedValue(
      members.map((item: { memberId: string; role: string }) =>
        item.memberId === 'actor-member-id' ? { ...item, role: 'member' } : item,
      ),
    );

    const result = await leaveOrganization({ orgSlug: 'acme' });

    expect(result).toEqual({ data: { left: true }, ok: true });
    expect(leaveOrganizationApi).toHaveBeenCalledWith({
      body: { organizationId: 'org-id' },
      headers: expect.any(Headers),
    });
  });
});
