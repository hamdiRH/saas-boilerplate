'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { audit } from '@/data/audit';
import { getOrgMembershipOrThrow, requirePermission, withOrgPermission } from '@/data/authz';
import { getMembers } from '@/data/organizations';
import { getSessionOrThrow, requireFreshSession } from '@/data/session';
import { auth } from '@/libs/auth';
import { mapAuthApiError } from '@/libs/auth-api-errors';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@/libs/errors';
import { assignableRoles, canManageTarget, hasRole, wouldLeaveNoOwner } from '@/libs/org-members';
import { createAction } from '@/utils/action';

const deleteOrganizationSchema = z.object({
  orgSlug: z.string().min(1),
  confirm: z.string(),
});

const handleDeleteOrganization = createAction(
  deleteOrganizationSchema,
  async ({ confirm, orgSlug }) => {
    const currentSession = await requireFreshSession();
    const { org } = await requirePermission(orgSlug, { organization: ['delete'] });

    if (confirm.trim() !== org.name) {
      throw new ValidationError({ fieldErrors: { confirm: ['validation.confirmPhrase'] } });
    }

    try {
      await auth.api.deleteOrganization({
        body: { organizationId: org.id },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }

    await audit(currentSession, {
      action: 'org.delete',
      organizationId: org.id,
      targetType: 'organization',
      targetId: org.id,
      metadata: { name: org.name },
    });
    return { deleted: true as const };
  },
  { guard: getSessionOrThrow },
);

export async function deleteOrganization(input: unknown) {
  return await handleDeleteOrganization(input);
}

async function loadMembers(organizationId: string, memberId: string) {
  const members = await getMembers(organizationId);
  const target = members.find((item) => item.memberId === memberId);
  if (!target) {
    throw new NotFoundError();
  }
  return { members: members.map((item) => ({ id: item.memberId, role: item.role })), target };
}

const roleSchema = z.object({
  orgSlug: z.string().min(1),
  memberId: z.string().min(1),
  role: z.enum(['admin', 'member']),
});
type RoleInput = z.output<typeof roleSchema>;

const handleUpdateRole = createAction(
  roleSchema,
  withOrgPermission({ member: ['update'] }, async (input: RoleInput, { org, member: actor }) => {
    const { members, target } = await loadMembers(org.id, input.memberId);

    if (
      !canManageTarget(actor.role, target.role) ||
      !assignableRoles(actor.role).includes(input.role)
    ) {
      throw new AuthorizationError({ messageKey: 'org.errors.notAllowed' });
    }
    if (wouldLeaveNoOwner(members, target.memberId, input.role)) {
      throw new ConflictError({ messageKey: 'org.errors.lastOwner' });
    }

    try {
      await auth.api.updateMemberRole({
        body: { memberId: target.memberId, role: input.role, organizationId: org.id },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { updated: true as const };
  }),
  { guard: getSessionOrThrow },
);

const removeSchema = z.object({ orgSlug: z.string().min(1), memberId: z.string().min(1) });
type RemoveInput = z.output<typeof removeSchema>;

const handleRemoveMember = createAction(
  removeSchema,
  withOrgPermission({ member: ['delete'] }, async (input: RemoveInput, { org, member: actor }) => {
    const { members, target } = await loadMembers(org.id, input.memberId);

    if (target.memberId === actor.id || !canManageTarget(actor.role, target.role)) {
      throw new AuthorizationError({ messageKey: 'org.errors.notAllowed' });
    }
    if (wouldLeaveNoOwner(members, target.memberId)) {
      throw new ConflictError({ messageKey: 'org.errors.lastOwner' });
    }

    try {
      await auth.api.removeMember({
        body: { memberIdOrEmail: target.memberId, organizationId: org.id },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { removed: true as const };
  }),
  { guard: getSessionOrThrow },
);

const leaveSchema = z.object({ orgSlug: z.string().min(1) });

const handleLeave = createAction(
  leaveSchema,
  async (input) => {
    const { org, member: me } = await getOrgMembershipOrThrow(input.orgSlug);
    const memberRows = await getMembers(org.id);
    const members = memberRows.map((item) => ({
      id: item.memberId,
      role: item.role,
    }));

    if (wouldLeaveNoOwner(members, me.id)) {
      throw new ConflictError({ messageKey: 'org.errors.lastOwner' });
    }

    try {
      await auth.api.leaveOrganization({
        body: { organizationId: org.id },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { left: true as const };
  },
  { guard: getSessionOrThrow },
);

const transferSchema = z.object({ orgSlug: z.string().min(1), memberId: z.string().min(1) });

const handleTransfer = createAction(
  transferSchema,
  async (input) => {
    const currentSession = await requireFreshSession();
    const { org, member: actor } = await getOrgMembershipOrThrow(input.orgSlug);
    if (!hasRole(actor.role, 'owner')) {
      throw new AuthorizationError({ messageKey: 'org.errors.notAllowed' });
    }

    const { target } = await loadMembers(org.id, input.memberId);
    if (target.memberId === actor.id) {
      throw new AuthorizationError({ messageKey: 'org.errors.notAllowed' });
    }

    const requestHeaders = await headers();
    try {
      await auth.api.updateMemberRole({
        body: { memberId: target.memberId, role: 'owner', organizationId: org.id },
        headers: requestHeaders,
      });
      await auth.api.updateMemberRole({
        body: { memberId: actor.id, role: 'admin', organizationId: org.id },
        headers: requestHeaders,
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    await audit(currentSession, {
      action: 'org.ownership_transfer',
      organizationId: org.id,
      targetType: 'member',
      targetId: target.memberId,
    });
    return { transferred: true as const };
  },
  { guard: getSessionOrThrow },
);

export async function updateMemberRole(input: unknown) {
  return await handleUpdateRole(input);
}

export async function removeMember(input: unknown) {
  return await handleRemoveMember(input);
}

export async function leaveOrganization(input: unknown) {
  return await handleLeave(input);
}

export async function transferOwnership(input: unknown) {
  return await handleTransfer(input);
}
