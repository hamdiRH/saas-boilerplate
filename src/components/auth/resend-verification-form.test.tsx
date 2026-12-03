import { beforeEach, expect, test, vi } from 'vitest';

import { ResendVerificationForm } from '@/components/auth/resend-verification-form';

import { renderWithIntl } from '../../../tests/utils/render';

const sendVerificationEmail = vi.hoisted(() => vi.fn());

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});
vi.mock('@/libs/auth-client', () => ({ authClient: { sendVerificationEmail } }));

beforeEach(() => {
  vi.clearAllMocks();
  sendVerificationEmail.mockResolvedValue({ error: null });
});

test('sends a verification link and shows the same response for every email', async () => {
  const screen = await renderWithIntl(<ResendVerificationForm />);
  await screen.getByLabelText('Email').fill('ada@example.com');
  await screen.getByRole('button', { name: 'Send a new link' }).click();

  await expect
    .element(screen.getByText('If the address is registered, a new link is on its way.'))
    .toBeVisible();
  expect(sendVerificationEmail).toHaveBeenCalledWith({
    callbackURL: '/verify-email',
    email: 'ada@example.com',
  });
});
