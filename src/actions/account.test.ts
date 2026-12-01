import { beforeEach, describe, expect, it, vi } from 'vitest';

import { changePassword } from './account';

const mocks = vi.hoisted(() => ({
  changePassword: vi.fn(),
  currentRequest: vi.fn(),
  getSessionOrThrow: vi.fn(),
  sendPasswordChangedEmail: vi.fn(),
}));

vi.mock('@/data/request', () => ({ currentRequest: mocks.currentRequest }));
vi.mock('@/data/session', () => ({ getSessionOrThrow: mocks.getSessionOrThrow }));
vi.mock('@/libs/auth', () => ({ auth: { api: { changePassword: mocks.changePassword } } }));
vi.mock('@/libs/auth-api-errors', () => ({ mapAuthApiError: (error: unknown) => error }));
vi.mock('@/libs/auth-emails', () => ({
  sendPasswordChangedEmail: mocks.sendPasswordChangedEmail,
}));
vi.mock('@/utils/background', () => ({ runInBackground: vi.fn() }));
vi.mock('next/headers', () => ({ headers: () => Promise.resolve(new Headers()) }));

describe('account actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionOrThrow.mockResolvedValue({
      user: { email: 'target@example.com', id: 'target-1' },
      session: { id: 'impersonated-session', impersonatedBy: 'admin-1' },
    });
  });

  it('refuses password changes during impersonation', async () => {
    const result = await changePassword({
      confirmPassword: 'Another-Passw0rd-123!',
      currentPassword: 'Str0ng-Passw0rd-Test!',
      newPassword: 'Another-Passw0rd-123!',
      revokeOtherSessions: false,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN', messageKey: 'admin.user.blockedWhileImpersonating' },
    });
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });
});
