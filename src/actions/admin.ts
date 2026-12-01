'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { getAdminOrThrow } from '@/data/admin';
import { findAdminTarget } from '@/data/admin-targets';
import { auth } from '@/libs/auth';
import { mapAuthApiError } from '@/libs/auth-api-errors';
import { AuthorizationError } from '@/libs/errors';
import { isPlatformAdmin } from '@/libs/platform-admin';
import { createAction } from '@/utils/action';

async function loadTarget(adminId: string, userId: string) {
  const target = await findAdminTarget(userId);
  if (target.id === adminId || isPlatformAdmin(target)) {
    throw new AuthorizationError();
  }
  return target;
}

const banSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().trim().max(200).optional(),
});
const userIdSchema = z.object({ userId: z.string().min(1) });
const roleSchema = z.object({ userId: z.string().min(1), role: z.enum(['user', 'admin']) });

const handleBan = createAction(
  banSchema,
  async ({ userId, reason }) => {
    const adminSession = await getAdminOrThrow();
    await loadTarget(adminSession.user.id, userId);
    try {
      await auth.api.banUser({
        body: { userId, banReason: reason || undefined },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { banned: true as const };
  },
  { guard: getAdminOrThrow },
);

const handleUnban = createAction(
  userIdSchema,
  async ({ userId }) => {
    const adminSession = await getAdminOrThrow();
    await loadTarget(adminSession.user.id, userId);
    try {
      await auth.api.unbanUser({ body: { userId }, headers: await headers() });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { unbanned: true as const };
  },
  { guard: getAdminOrThrow },
);

const handleRevoke = createAction(
  userIdSchema,
  async ({ userId }) => {
    const adminSession = await getAdminOrThrow();
    await loadTarget(adminSession.user.id, userId);
    try {
      await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { revoked: true as const };
  },
  { guard: getAdminOrThrow },
);

const handleSetRole = createAction(
  roleSchema,
  async ({ userId, role }) => {
    const adminSession = await getAdminOrThrow();
    if (userId === adminSession.user.id) {
      throw new AuthorizationError();
    }
    try {
      await auth.api.setRole({ body: { userId, role }, headers: await headers() });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    return { role };
  },
  { guard: getAdminOrThrow },
);

export async function banUser(input: unknown) {
  const result = await handleBan(input);
  return result;
}

export async function unbanUser(input: unknown) {
  const result = await handleUnban(input);
  return result;
}

export async function revokeUserSessions(input: unknown) {
  const result = await handleRevoke(input);
  return result;
}

export async function setUserRole(input: unknown) {
  const result = await handleSetRole(input);
  return result;
}
