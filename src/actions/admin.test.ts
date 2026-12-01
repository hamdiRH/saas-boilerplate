import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthorizationError } from '@/libs/errors';

import { banUser, setUserRole } from './admin';

const mocks = vi.hoisted(() => ({
  getAdminOrThrow: vi.fn(),
  findAdminTarget: vi.fn(),
  banUser: vi.fn(),
  unbanUser: vi.fn(),
  revokeUserSessions: vi.fn(),
  setRole: vi.fn(),
}));

vi.mock('@/data/admin', () => ({
  getAdminOrThrow: mocks.getAdminOrThrow,
}));
vi.mock('@/data/admin-targets', () => ({ findAdminTarget: mocks.findAdminTarget }));
vi.mock('@/libs/auth', () => ({
  auth: {
    api: {
      banUser: mocks.banUser,
      unbanUser: mocks.unbanUser,
      revokeUserSessions: mocks.revokeUserSessions,
      setRole: mocks.setRole,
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
    mocks.banUser.mockResolvedValue({});
    mocks.setRole.mockResolvedValue({});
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

    const roleResult = await setUserRole({ userId: 'admin-1', role: 'user' });
    expect(roleResult).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(mocks.setRole).not.toHaveBeenCalled();
  });
});
