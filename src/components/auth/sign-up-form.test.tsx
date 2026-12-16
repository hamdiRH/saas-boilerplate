import { beforeEach, expect, test, vi } from 'vitest';

import { SignUpForm } from '@/components/auth/sign-up-form';

import { renderWithIntl } from '../../../tests/utils/render';

const signUpEmail = vi.hoisted(() => vi.fn());

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});
vi.mock('@/libs/auth-client', () => ({
  authClient: { signUp: { email: signUpEmail }, sendVerificationEmail: vi.fn() },
}));

const PASSWORD = 'Correct-Horse-Battery-9';

async function fillAndSubmit(screen: Awaited<ReturnType<typeof renderWithIntl>>) {
  await screen.getByLabelText('Name').fill('Ada Lovelace');
  await screen.getByLabelText('Email').fill('ada@example.com');
  await screen.getByLabelText('Password', { exact: true }).fill(PASSWORD);
  await screen.getByLabelText('Confirm password').fill(PASSWORD);
  await screen.getByRole('button', { name: 'Create account' }).click();
}

beforeEach(() => {
  vi.clearAllMocks();
  signUpEmail.mockResolvedValue({ data: {}, error: null });
});

test('verifies the email on the plain verify page by default', async () => {
  const screen = await renderWithIntl(<SignUpForm />);
  await fillAndSubmit(screen);

  await vi.waitFor(() =>
    expect(signUpEmail).toHaveBeenCalledWith({
      callbackURL: '/verify-email',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password: PASSWORD,
    }),
  );
});

test('carries the invitation destination through email verification', async () => {
  const screen = await renderWithIntl(<SignUpForm nextUrl="/accept-invitation/inv-1" />);
  await fillAndSubmit(screen);

  await vi.waitFor(() =>
    expect(signUpEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        callbackURL: `/verify-email?callbackUrl=${encodeURIComponent('/accept-invitation/inv-1')}`,
      }),
    ),
  );
});
