import { beforeEach, expect, test, vi } from 'vitest';

import { ChangeEmailForm } from '@/components/account/change-email-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { changeEmail, toastSuccess } = vi.hoisted(() => ({
  changeEmail: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});
vi.mock('@/libs/auth-client', () => ({ authClient: { changeEmail } }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  changeEmail.mockResolvedValue({ error: null });
});

test('requests a confirmation for the new email and clears the form on success', async () => {
  const screen = await renderWithIntl(<ChangeEmailForm />);
  const email = screen.getByLabelText('New email');
  await email.fill('ada-new@example.com');
  await screen.getByRole('button', { name: 'Change email' }).click();

  await vi.waitFor(() =>
    expect(changeEmail).toHaveBeenCalledWith({
      callbackURL: '/dashboard/account/profile',
      newEmail: 'ada-new@example.com',
    }),
  );
  await expect.element(email).toHaveValue('');
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});
