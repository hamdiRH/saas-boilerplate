import { beforeEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { MfaManage } from '@/components/account/mfa-manage';

import { renderWithIntl } from '../../../tests/utils/render';

const { disable, generateBackupCodes, refresh, toastSuccess } = vi.hoisted(() => ({
  disable: vi.fn(),
  generateBackupCodes: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), refresh }) };
});
vi.mock('@/libs/auth-client', () => ({
  authClient: { twoFactor: { disable, generateBackupCodes } },
}));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  disable.mockResolvedValue({ error: null });
  generateBackupCodes.mockResolvedValue({ data: { backupCodes: ['new-code'] }, error: null });
});

test('regenerates backup codes and returns to MFA management after confirmation', async () => {
  const screen = await renderWithIntl(<MfaManage />);
  await screen.getByRole('button', { name: 'Regenerate backup codes' }).click();
  const dialog = screen.getByRole('dialog');
  const password = dialog.getByLabelText('Confirm your password');
  await password.fill('Current-Pass-123');
  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByText('new-code')).toBeVisible();
  expect(generateBackupCodes).toHaveBeenCalledWith({ password: 'Current-Pass-123' });
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());

  await screen.getByText('I have saved my backup codes').click({ force: true });
  await screen.getByRole('button', { name: 'Done' }).click();
  await expect.element(screen.getByText('Enabled')).toBeVisible();
});

test('disables MFA with the confirmed password and refreshes the account', async () => {
  const screen = await renderWithIntl(<MfaManage />);
  await screen.getByRole('button', { name: 'Disable two-factor' }).click();
  const dialog = screen.getByRole('dialog');
  const password = dialog.getByLabelText('Confirm your password');
  await password.fill('Current-Pass-123');
  await userEvent.keyboard('{Enter}');

  await vi.waitFor(() => expect(disable).toHaveBeenCalledWith({ password: 'Current-Pass-123' }));
  expect(refresh).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});
