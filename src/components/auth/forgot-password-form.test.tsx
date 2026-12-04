import { beforeEach, expect, test, vi } from 'vitest';

import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

import { renderWithIntl } from '../../../tests/utils/render';

const requestPasswordReset = vi.hoisted(() => vi.fn());

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});
vi.mock('@/libs/auth-client', () => ({ authClient: { requestPasswordReset } }));

beforeEach(() => {
  vi.clearAllMocks();
  requestPasswordReset.mockResolvedValue({ error: null });
});

test('blocks invalid email addresses without requesting a reset link', async () => {
  const screen = await renderWithIntl(<ForgotPasswordForm />);
  await screen.getByLabelText('Email').fill('not-an-email');
  await screen.getByRole('button', { name: 'Send reset link' }).click();

  await expect.element(screen.getByText('Enter a valid email address')).toBeVisible();
  expect(requestPasswordReset).not.toHaveBeenCalled();
});

test('shows the same privacy-preserving confirmation after requesting a reset link', async () => {
  requestPasswordReset.mockResolvedValue({ error: { code: 'USER_NOT_FOUND', status: 404 } });
  const screen = await renderWithIntl(<ForgotPasswordForm />);
  await screen.getByLabelText('Email').fill('ada@example.com');
  await screen.getByRole('button', { name: 'Send reset link' }).click();

  await expect.element(screen.getByText(/If an account exists for ada@example.com/u)).toBeVisible();
  expect(requestPasswordReset).toHaveBeenCalledWith({
    email: 'ada@example.com',
    redirectTo: '/reset-password',
  });
});
