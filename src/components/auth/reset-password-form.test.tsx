import { beforeEach, expect, test, vi } from 'vitest';

import { ResetPasswordForm } from '@/components/auth/reset-password-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { replace, resetPassword, toastSuccess } = vi.hoisted(() => ({
  replace: vi.fn(),
  resetPassword: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), replace }) };
});
vi.mock('@/libs/auth-client', () => ({ authClient: { resetPassword } }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  resetPassword.mockResolvedValue({ error: null });
});

async function submitReset(screen: Awaited<ReturnType<typeof renderWithIntl>>) {
  await screen.getByLabelText('New password').fill('Str0ng-New-Password-123');
  await screen.getByLabelText('Confirm new password').fill('Str0ng-New-Password-123');
  await screen.getByRole('button', { name: 'Reset password' }).click();
}

test('requires matching passwords before sending a reset request', async () => {
  const screen = await renderWithIntl(<ResetPasswordForm token="reset-token" />);
  await screen.getByLabelText('New password').fill('Str0ng-New-Password-123');
  await screen.getByLabelText('Confirm new password').fill('Different-Password-123');
  await screen.getByRole('button', { name: 'Reset password' }).click();

  await expect.element(screen.getByText('Passwords do not match')).toBeVisible();
  expect(resetPassword).not.toHaveBeenCalled();
});

test('resets the password and redirects to sign-in on success', async () => {
  const screen = await renderWithIntl(<ResetPasswordForm token="reset-token" />);
  await submitReset(screen);

  await vi.waitFor(() =>
    expect(resetPassword).toHaveBeenCalledWith({
      newPassword: 'Str0ng-New-Password-123',
      token: 'reset-token',
    }),
  );
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
  expect(replace).toHaveBeenCalledWith('/sign-in');
});

test('shows an API error without redirecting', async () => {
  resetPassword.mockResolvedValue({ error: { code: 'INVALID_TOKEN', status: 400 } });
  const screen = await renderWithIntl(<ResetPasswordForm token="expired-token" />);
  await submitReset(screen);

  await expect.element(screen.getByRole('alert')).toBeVisible();
  expect(replace).not.toHaveBeenCalled();
});
