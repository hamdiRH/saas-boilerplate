import { beforeEach, expect, test, vi } from 'vitest';

import { ChangePasswordForm } from '@/components/account/change-password-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { changePassword, toastSuccess } = vi.hoisted(() => ({
  changePassword: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/actions/account', () => ({ changePassword }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  changePassword.mockResolvedValue({ ok: true, data: { changed: true } });
});

test('changes the password and keeps the default other-session revocation enabled', async () => {
  const screen = await renderWithIntl(<ChangePasswordForm />);
  await screen.getByLabelText('Current password').fill('Current-Pass-123');
  await screen.getByLabelText('New password').fill('New-Password-12345');
  await screen.getByLabelText('Confirm new password').fill('New-Password-12345');
  await screen.getByRole('button', { name: 'Change password' }).click();

  await vi.waitFor(() =>
    expect(changePassword).toHaveBeenCalledWith({
      confirmPassword: 'New-Password-12345',
      currentPassword: 'Current-Pass-123',
      newPassword: 'New-Password-12345',
      revokeOtherSessions: true,
    }),
  );
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});
