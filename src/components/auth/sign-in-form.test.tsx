import { beforeEach, expect, test, vi } from 'vitest';

import { SignInForm } from '@/components/auth/sign-in-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { emailSignIn, push, refresh } = vi.hoisted(() => ({
  emailSignIn: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('@/hooks/use-passkey-autofill', () => ({
  usePasskeyAutofill: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  Link: 'a',
  getPathname: () => '/two-factor',
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: {
    sendVerificationEmail: vi.fn(),
    signIn: { email: emailSignIn },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

test('redirects a password sign-in requiring MFA to the localized challenge', async () => {
  emailSignIn.mockResolvedValue({ data: { twoFactorRedirect: true }, error: null });
  const screen = await renderWithIntl(<SignInForm callbackUrl="/dashboard" />);

  await screen.getByLabelText('Email', { exact: true }).fill('ada@example.com');
  await screen.getByLabelText('Password', { exact: true }).fill('Str0ng-Passw0rd-123');
  await screen.getByRole('button', { name: 'Sign in' }).click();

  await vi.waitFor(() =>
    expect(emailSignIn).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'Str0ng-Passw0rd-123',
    }),
  );
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/two-factor?callbackUrl=%2Fdashboard'));
  expect(refresh).not.toHaveBeenCalled();
});
