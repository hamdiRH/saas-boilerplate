import { beforeEach, expect, test, vi } from 'vitest';

import { TotpSetup } from '@/components/account/totp-setup';

import { renderWithIntl } from '../../../tests/utils/render';

const { enable, refresh, toastSuccess, verifyTotp } = vi.hoisted(() => ({
  enable: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  verifyTotp: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), refresh }) };
});
vi.mock('@/libs/auth-client', () => ({ authClient: { twoFactor: { enable, verifyTotp } } }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

const enrollment = {
  data: {
    backupCodes: ['aaaaa-bbbbb'],
    method: 'totp',
    totpURI: 'otpauth://totp/App:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=App',
  },
  error: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  enable.mockResolvedValue(enrollment);
  verifyTotp.mockResolvedValue({ error: null });
});

async function reachScanStep(screen: Awaited<ReturnType<typeof renderWithIntl>>) {
  await screen.getByLabelText('Confirm your password').fill('Str0ng-Passw0rd!');
  await screen.getByRole('button', { name: 'Enable two-factor' }).click();
}

test('requires a password before showing the QR code and manual secret', async () => {
  const screen = await renderWithIntl(<TotpSetup />);
  await expect.element(screen.getByRole('button', { name: 'Enable two-factor' })).toBeDisabled();

  await reachScanStep(screen);
  await expect.element(screen.getByText(/JBSW/u)).toBeVisible();
  expect(enable).toHaveBeenCalledWith({ method: 'totp', password: 'Str0ng-Passw0rd!' });
});

test('does not send a malformed authenticator code to the server', async () => {
  const screen = await renderWithIntl(<TotpSetup />);
  await reachScanStep(screen);
  await screen.getByLabelText('6-digit code').fill('12');
  await screen.getByRole('button', { name: 'Verify and enable' }).click();

  await expect.element(screen.getByText('Enter the 6-digit code')).toBeVisible();
  expect(verifyTotp).not.toHaveBeenCalled();
});

test('shows backup codes only after the authenticator accepts the code', async () => {
  const screen = await renderWithIntl(<TotpSetup />);
  await reachScanStep(screen);
  await screen.getByLabelText('6-digit code').fill('123456');
  await screen.getByRole('button', { name: 'Verify and enable' }).click();

  await expect.element(screen.getByText('aaaaa-bbbbb')).toBeVisible();
  expect(verifyTotp).toHaveBeenCalledWith({ code: '123456' });
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});

test('keeps setup pending when the authentication client does not return a TOTP method', async () => {
  enable.mockResolvedValue({
    data: { method: 'sms', totpURI: '', backupCodes: [] },
    error: null,
  });
  const screen = await renderWithIntl(<TotpSetup />);
  await reachScanStep(screen);

  await expect.element(screen.getByRole('button', { name: 'Enable two-factor' })).toBeVisible();
  expect(screen.getByLabelText('6-digit code').elements()).toHaveLength(0);
});
