import { beforeEach, expect, test, vi } from 'vitest';

import { ReauthNotice } from '@/components/account/reauth-notice';

import { renderWithIntl } from '../../../tests/utils/render';

const { replace, signOut } = vi.hoisted(() => ({ replace: vi.fn(), signOut: vi.fn() }));

vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/libs/auth-client', () => ({ authClient: { signOut } }));

beforeEach(() => {
  vi.clearAllMocks();
  signOut.mockResolvedValue({ data: { success: true }, error: null });
});

test('returns to the protected organization settings after signing in again', async () => {
  const screen = await renderWithIntl(<ReauthNotice callbackUrl="/dashboard/acme/settings" />);
  await screen.getByRole('button', { name: 'Sign in again' }).click();

  expect(signOut).toHaveBeenCalledOnce();
  expect(replace).toHaveBeenCalledWith({
    pathname: '/sign-in',
    query: { callbackUrl: '/dashboard/acme/settings' },
  });
});
