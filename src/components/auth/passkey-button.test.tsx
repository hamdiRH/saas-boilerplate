import { beforeEach, expect, test, vi } from 'vitest';

import { PasskeyButton } from '@/components/auth/passkey-button';

import { renderWithIntl } from '../../../tests/utils/render';

const { passkeySignIn, push, refresh, usePasskeySupport } = vi.hoisted(() => ({
  passkeySignIn: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  usePasskeySupport: vi.fn(),
}));

vi.mock('@/hooks/use-passkey-support', () => ({ usePasskeySupport }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock('@/libs/auth-client', () => ({ authClient: { signIn: { passkey: passkeySignIn } } }));

beforeEach(() => {
  vi.clearAllMocks();
  usePasskeySupport.mockReturnValue(true);
  passkeySignIn.mockResolvedValue({ error: null });
});

test('does not render a passkey control when the browser lacks support', async () => {
  usePasskeySupport.mockReturnValue(false);
  const screen = await renderWithIntl(<PasskeyButton callbackUrl="/dashboard" />);

  expect(screen.getByRole('button').elements()).toHaveLength(0);
});

test('redirects and refreshes after a successful passkey sign-in', async () => {
  const screen = await renderWithIntl(<PasskeyButton callbackUrl="/fr/dashboard" />);
  await screen.getByRole('button', { name: 'Sign in with a passkey' }).click();

  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/fr/dashboard'));
  expect(refresh).toHaveBeenCalledOnce();
});

test('explains a cancelled passkey request without redirecting', async () => {
  passkeySignIn.mockResolvedValue({
    error: { code: 'PASSKEY_NOT_FOUND', status: 400 },
  });
  const screen = await renderWithIntl(<PasskeyButton callbackUrl="/dashboard" />);
  await screen.getByRole('button', { name: 'Sign in with a passkey' }).click();

  await expect.element(screen.getByRole('alert')).toBeVisible();
  expect(push).not.toHaveBeenCalled();
});
