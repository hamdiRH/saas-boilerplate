import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthorizationError } from '@/libs/errors';

import { banUser, setUserRole, startImpersonation, stopImpersonation } from './admin';

const mocks = vi.hoisted(() => ({
  getAdminOrThrow: vi.fn(),
  getSessionOrThrow: vi.fn(),
  findAdminTarget: vi.fn(),
  audit: vi.fn(),
  banUser: vi.fn(),
  unbanUser: vi.fn(),
  revokeUserSessions: vi.fn(),
  setRole: vi.fn(),
  impersonateUser: vi.fn(),
  stopImpersonating: vi.fn(),
}));

vi.mock('@/data/admin', () => ({
  getAdminOrThrow: mocks.getAdminOrThrow,
}));
vi.mock('@/data/admin-targets', () => ({ findAdminTarget: mocks.findAdminTarget }));
vi.mock('@/data/audit', () => ({ audit: mocks.audit }));
vi.mock('@/data/session', () => ({ getSessionOrThrow: mocks.getSessionOrThrow }));
vi.mock('@/libs/auth', () => ({
  auth: {
    api: {
      banUser: mocks.banUser,
      unbanUser: mocks.unbanUser,
      revokeUserSessions: mocks.revokeUserSessions,
      setRole: mocks.setRole,
      impersonateUser: mocks.impersonateUser,
      stopImpersonating: mocks.stopImpersonating,
    },
  },
}));
vi.mock('next/headers', () => ({ headers: () => Promise.resolve(new Headers()) }));

const adminSession = {
  user: { email: 'admin@example.com', emailVerified: true, id: 'admin-1', role: 'admin' },
  session: { id: 'session-1' },
};

describe('admin actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAdminOrThrow.mockResolvedValue(adminSession);
    mocks.findAdminTarget.mockResolvedValue({ id: 'target-1', role: 'user' });
    mocks.getSessionOrThrow.mockResolvedValue(adminSession);
    mocks.banUser.mockResolvedValue({});
    mocks.setRole.mockResolvedValue({});
    mocks.impersonateUser.mockResolvedValue({});
    mocks.stopImpersonating.mockResolvedValue({});
    mocks.audit.mockResolvedValue(undefined);
  });

  it('authorizes before validating action input', async () => {
    mocks.getAdminOrThrow.mockRejectedValue(new AuthorizationError());

    const result = await banUser(null);

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.findAdminTarget).not.toHaveBeenCalled();
    expect(mocks.banUser).not.toHaveBeenCalled();
  });

  it('prevents banning the current admin or another administrator', async () => {
    mocks.findAdminTarget.mockResolvedValueOnce({ id: 'admin-1', role: 'admin' });
    const selfResult = await banUser({ userId: 'admin-1' });
    expect(selfResult).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });

    mocks.findAdminTarget.mockResolvedValueOnce({ id: 'other-admin', role: 'admin' });
    const otherAdminResult = await banUser({ userId: 'other-admin' });
    expect(otherAdminResult).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.banUser).not.toHaveBeenCalled();
  });

  it('trims ban reasons and never allows an admin to change their own role', async () => {
    const banResult = await banUser({ userId: 'target-1', reason: '  abuse  ' });
    expect(banResult).toMatchObject({ ok: true, data: { banned: true } });
    expect(mocks.banUser).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: 'target-1', banReason: 'abuse' } }),
    );
    expect(mocks.audit).toHaveBeenCalledWith(
      adminSession,
      expect.objectContaining({ action: 'user.ban', targetId: 'target-1' }),
    );

    const roleResult = await setUserRole({ userId: 'admin-1', role: 'user' });
    expect(roleResult).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.setRole).not.toHaveBeenCalled();
  });

  it('audits a successful impersonation and refuses nested impersonation', async () => {
    const result = await startImpersonation({ userId: 'target-1' });
    expect(result).toMatchObject({ ok: true, data: { started: true } });
    expect(mocks.impersonateUser).toHaveBeenCalled();
    expect(mocks.audit).toHaveBeenCalledWith(
      adminSession,
      expect.objectContaining({ action: 'impersonation.start', targetId: 'target-1' }),
    );

    mocks.getAdminOrThrow.mockResolvedValue({
      ...adminSession,
      session: { id: 'session-1', impersonatedBy: 'previous-admin' },
    });
    const nestedResult = await startImpersonation({ userId: 'target-2' });
    expect(nestedResult).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.impersonateUser).toHaveBeenCalledTimes(1);
  });

  it('stops only an active impersonation and audits with the original admin id', async () => {
    const impersonatedSession = {
      user: { email: 'target@example.com', emailVerified: true, id: 'target-1', role: 'user' },
      session: { id: 'impersonated-session', impersonatedBy: 'admin-1' },
    };
    mocks.getSessionOrThrow.mockResolvedValue(impersonatedSession);

    const result = await stopImpersonation();

    expect(result).toMatchObject({ ok: true, data: { adminId: 'admin-1' } });
    expect(mocks.stopImpersonating).toHaveBeenCalled();
    expect(mocks.audit).toHaveBeenCalledWith(
      impersonatedSession,
      expect.objectContaining({ action: 'impersonation.stop', targetId: 'target-1' }),
    );

    mocks.getSessionOrThrow.mockResolvedValue(adminSession);
    const notImpersonating = await stopImpersonation();
    expect(notImpersonating).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.stopImpersonating).toHaveBeenCalledTimes(1);
  });
});
