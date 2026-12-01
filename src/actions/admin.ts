'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { getAdminOrThrow } from '@/data/admin';
import { findAdminTarget } from '@/data/admin-targets';
import { audit } from '@/data/audit';
import { getSessionOrThrow } from '@/data/session';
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
    await audit(adminSession, {
      action: 'user.ban',
      targetType: 'user',
      targetId: userId,
      metadata: { reason: reason || null },
    });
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
    await audit(adminSession, { action: 'user.unban', targetType: 'user', targetId: userId });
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
    await audit(adminSession, {
      action: 'user.sessions_revoke',
      targetType: 'user',
      targetId: userId,
    });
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
    await audit(adminSession, {
      action: 'user.role_change',
      targetType: 'user',
      targetId: userId,
      metadata: { role },
    });
    return { role };
  },
  { guard: getAdminOrThrow },
);

const handleStartImpersonation = createAction(
  userIdSchema,
  async ({ userId }) => {
    const adminSession = await getAdminOrThrow();
    if (adminSession.session.impersonatedBy) {
      throw new AuthorizationError();
    }
    await loadTarget(adminSession.user.id, userId);

    try {
      await auth.api.impersonateUser({ body: { userId }, headers: await headers() });
    } catch (error) {
      throw mapAuthApiError(error);
    }
    await audit(adminSession, {
      action: 'impersonation.start',
      targetType: 'user',
      targetId: userId,
    });
    return { started: true as const };
  },
  { guard: getAdminOrThrow },
);

const handleStopImpersonation = createAction(z.object({}), async () => {
  const current = await getSessionOrThrow();
  const adminId = current.session.impersonatedBy;
  if (!adminId) {
    throw new AuthorizationError();
  }

  try {
    await auth.api.stopImpersonating({ headers: await headers() });
  } catch (error) {
    throw mapAuthApiError(error);
  }
  await audit(current, {
    action: 'impersonation.stop',
    targetType: 'user',
    targetId: current.user.id,
  });
  return { adminId };
});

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

export async function startImpersonation(input: unknown) {
  const result = await handleStartImpersonation(input);
  return result;
}

export async function stopImpersonation() {
  const result = await handleStopImpersonation({});
  return result;
}
