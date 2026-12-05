import { beforeEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { DeleteAccountForm } from '@/components/account/delete-account-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { deleteUser, refresh, replace, toastSuccess } = vi.hoisted(() => ({
  deleteUser: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return {
    ...navigationModule,
    useRouter: () => ({ ...navigationModule.useRouter(), refresh, replace }),
  };
});
vi.mock('@/libs/auth-client', () => ({ authClient: { deleteUser } }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  deleteUser.mockResolvedValue({ error: null });
});

test('requires the exact confirmation phrase and password before deleting an account', async () => {
  const screen = await renderWithIntl(<DeleteAccountForm />);
  await screen.getByRole('button', { name: 'Delete my account' }).click();
  const dialog = screen.getByRole('dialog');
  const confirmation = dialog.getByLabelText('Confirmation');
  const password = dialog.getByLabelText('Password');

  await confirmation.fill('DELETE-NOT');
  await password.fill('Current-Pass-123');
  await userEvent.keyboard('{Enter}');
  await expect.element(dialog.getByRole('alert')).toBeVisible();
  expect(deleteUser).not.toHaveBeenCalled();

  await confirmation.fill('DELETE');
  await userEvent.keyboard('{Enter}');

  await vi.waitFor(() => expect(deleteUser).toHaveBeenCalledWith({ password: 'Current-Pass-123' }));
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
  expect(replace).toHaveBeenCalledWith('/');
  expect(refresh).toHaveBeenCalledOnce();
});
