import { beforeEach, expect, test, vi } from 'vitest';

import { CheckEmail } from '@/components/auth/check-email';

import { renderWithIntl } from '../../../tests/utils/render';

const { cooldown, sendVerificationEmail } = vi.hoisted(() => ({
  cooldown: { remaining: 0, start: vi.fn() },
  sendVerificationEmail: vi.fn(),
}));

vi.mock('@/hooks/use-cooldown', () => ({ useCooldown: () => cooldown }));
vi.mock('@/libs/auth-client', () => ({ authClient: { sendVerificationEmail } }));

beforeEach(() => {
  vi.clearAllMocks();
  cooldown.remaining = 0;
  sendVerificationEmail.mockResolvedValue({ error: null });
});

test('resends a verification email and starts the cooldown', async () => {
  const screen = await renderWithIntl(
    <CheckEmail email="ada@example.com" callbackURL="/dashboard" />,
  );
  await screen.getByRole('button', { name: 'Resend email' }).click();

  await expect.element(screen.getByText('Verification email sent again.')).toBeVisible();
  expect(sendVerificationEmail).toHaveBeenCalledWith({
    callbackURL: '/dashboard',
    email: 'ada@example.com',
  });
  expect(cooldown.start).toHaveBeenCalledOnce();
});

test('disables resending while the cooldown is active', async () => {
  cooldown.remaining = 12;
  const screen = await renderWithIntl(
    <CheckEmail email="ada@example.com" callbackURL="/dashboard" />,
  );

  await expect
    .element(screen.getByRole('button', { name: 'Resend available in 12s' }))
    .toBeDisabled();
  expect(sendVerificationEmail).not.toHaveBeenCalled();
});
