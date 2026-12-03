import { beforeEach, expect, test, vi } from 'vitest';

import { MagicLinkForm } from '@/components/auth/magic-link-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { magicLink, start } = vi.hoisted(() => ({ magicLink: vi.fn(), start: vi.fn() }));

vi.mock('@/hooks/use-cooldown', () => ({
  useCooldown: () => ({ remaining: 0, start }),
}));
vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});
vi.mock('@/libs/auth-client', () => ({ authClient: { signIn: { magicLink } } }));

beforeEach(() => {
  vi.clearAllMocks();
  magicLink.mockResolvedValue({ error: null });
});

test('sends a sign-in link with callback paths for success and failure', async () => {
  const screen = await renderWithIntl(<MagicLinkForm callbackUrl="/dashboard" />);
  await screen.getByLabelText('Email').fill('ada@example.com');
  await screen.getByRole('button', { name: 'Send sign-in link' }).click();

  await expect.element(screen.getByText(/If you can sign in with ada@example.com/u)).toBeVisible();
  expect(magicLink).toHaveBeenCalledWith({
    callbackURL: '/dashboard',
    email: 'ada@example.com',
    errorCallbackURL: '/sign-in',
    newUserCallbackURL: '/dashboard',
  });
  expect(start).toHaveBeenCalledOnce();
});

test('keeps the form visible and reports an error if sending fails', async () => {
  magicLink.mockResolvedValue({ error: { code: 'INVALID_EMAIL_OR_PASSWORD', status: 400 } });
  const screen = await renderWithIntl(<MagicLinkForm callbackUrl="/dashboard" />);
  await screen.getByLabelText('Email').fill('ada@example.com');
  await screen.getByRole('button', { name: 'Send sign-in link' }).click();

  await expect.element(screen.getByRole('alert')).toBeVisible();
  expect(start).not.toHaveBeenCalled();
});
