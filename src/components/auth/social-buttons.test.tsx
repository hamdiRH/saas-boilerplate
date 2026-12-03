import { beforeEach, expect, test, vi } from 'vitest';

import { SocialButtons } from '@/components/auth/social-buttons';

import { renderWithIntl } from '../../../tests/utils/render';

const socialSignIn = vi.hoisted(() => vi.fn());

vi.mock('@/libs/auth-client', () => ({ authClient: { signIn: { social: socialSignIn } } }));

beforeEach(() => {
  vi.clearAllMocks();
  socialSignIn.mockResolvedValue({ data: null, error: null });
});

test('starts provider sign-in with callback paths and does not render for an empty list', async () => {
  const empty = await renderWithIntl(
    <SocialButtons providers={[]} callbackUrl="/dashboard" errorCallbackUrl="/sign-in" />,
  );
  expect(empty.getByRole('button').elements()).toHaveLength(0);

  const screen = await renderWithIntl(
    <SocialButtons
      providers={[{ id: 'github', label: 'GitHub' }]}
      callbackUrl="/dashboard"
      errorCallbackUrl="/sign-in"
    />,
  );
  await screen.getByRole('button', { name: 'Continue with GitHub' }).click();

  await vi.waitFor(() =>
    expect(socialSignIn).toHaveBeenCalledWith({
      callbackURL: '/dashboard',
      errorCallbackURL: '/sign-in',
      newUserCallbackURL: '/dashboard',
      provider: 'github',
    }),
  );
});
