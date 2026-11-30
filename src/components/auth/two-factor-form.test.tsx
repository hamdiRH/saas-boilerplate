import { beforeEach, expect, test, vi } from 'vitest';

import { TwoFactorForm } from '@/components/auth/two-factor-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { push, refresh, verifyBackupCode, verifyTotp } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  verifyBackupCode: vi.fn(),
  verifyTotp: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: { twoFactor: { verifyBackupCode, verifyTotp } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  verifyBackupCode.mockResolvedValue({ error: null });
  verifyTotp.mockResolvedValue({ error: null });
});

test('automatically verifies a six-digit TOTP code and remembers the device choice', async () => {
  const screen = await renderWithIntl(<TwoFactorForm callbackUrl="/dashboard" />);

  await screen.getByText('Trust this device for 30 days').click();
  await screen.getByLabelText('Authentication code').fill('123456');

  await vi.waitFor(() =>
    expect(verifyTotp).toHaveBeenCalledWith({ code: '123456', trustDevice: true }),
  );
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
  expect(refresh).toHaveBeenCalledOnce();
});

test('clears a rejected TOTP code and shows a translated error', async () => {
  verifyTotp.mockResolvedValue({ error: { code: 'INVALID_CODE', status: 400 } });
  const screen = await renderWithIntl(<TwoFactorForm callbackUrl="/dashboard" />);

  const codeField = screen.getByLabelText('Authentication code');
  await codeField.fill('123456');

  await expect
    .element(screen.getByText('That code is not valid. Check it and try again.'))
    .toBeVisible();
  await expect.element(codeField).toHaveValue('');
  expect(push).not.toHaveBeenCalled();
});

test('submits a backup code and returns to the requested page', async () => {
  const screen = await renderWithIntl(<TwoFactorForm callbackUrl="/dashboard" />);

  await screen.getByRole('button', { name: 'Use a backup code instead' }).click();
  await screen.getByLabelText('Backup code').fill('ABCD-EFGH');
  await screen.getByRole('button', { name: 'Verify' }).click();

  await vi.waitFor(() =>
    expect(verifyBackupCode).toHaveBeenCalledWith({
      code: 'ABCD-EFGH',
      trustDevice: false,
    }),
  );
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
});
