import { beforeEach, expect, test, vi } from 'vitest';

import { SignInForm } from '@/components/auth/sign-in-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { emailSignIn, push, refresh, sendVerificationEmail } = vi.hoisted(() => ({
  emailSignIn: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  sendVerificationEmail: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('@/hooks/use-passkey-autofill', () => ({
  usePasskeyAutofill: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  Link: 'a',
  getPathname: ({ href }: { href: string }) => href,
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: {
    sendVerificationEmail,
    signIn: { email: emailSignIn },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

async function submit(screen: Awaited<ReturnType<typeof renderWithIntl>>) {
  await screen.getByLabelText('Email', { exact: true }).fill('ada@example.com');
  await screen.getByLabelText('Password', { exact: true }).fill('Str0ng-Passw0rd-123');
  await screen.getByRole('button', { name: 'Sign in' }).click();
}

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

test('rejects empty credentials before calling the auth client', async () => {
  const screen = await renderWithIntl(<SignInForm callbackUrl="/dashboard" />);
  await screen.getByRole('button', { name: 'Sign in' }).click();

  await expect.element(screen.getByText('Enter a valid email address')).toBeVisible();
  expect(emailSignIn).not.toHaveBeenCalled();
});

test('shows a generic message for invalid credentials', async () => {
  emailSignIn.mockResolvedValue({
    data: null,
    error: { code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 },
  });
  const screen = await renderWithIntl(<SignInForm callbackUrl="/dashboard" />);
  await submit(screen);

  await expect.element(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
  expect(push).not.toHaveBeenCalled();
});

test('sends an unverified user a fresh verification link', async () => {
  emailSignIn.mockResolvedValue({
    data: null,
    error: { code: 'EMAIL_NOT_VERIFIED', status: 403 },
  });
  const screen = await renderWithIntl(<SignInForm callbackUrl="/dashboard" />);
  await submit(screen);

  await expect.element(screen.getByRole('alert')).toBeVisible();
  expect(sendVerificationEmail).toHaveBeenCalledWith({
    callbackURL: '/verify-email',
    email: 'ada@example.com',
  });
});
