import { beforeEach, expect, test, vi } from 'vitest';

import { ProfileForm } from '@/components/account/profile-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { refresh, toastSuccess, updateUser } = vi.hoisted(() => ({
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), refresh }) };
});
vi.mock('@/libs/auth-client', () => ({ authClient: { updateUser } }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  updateUser.mockResolvedValue({ error: null });
});

test('saves the updated profile name and refreshes server-rendered account details', async () => {
  const screen = await renderWithIntl(<ProfileForm name="Ada Lovelace" />);
  await screen.getByLabelText('Name').fill('Ada Byron');
  await screen.getByRole('button', { name: 'Save changes' }).click();

  await vi.waitFor(() => expect(updateUser).toHaveBeenCalledWith({ name: 'Ada Byron' }));
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
  expect(refresh).toHaveBeenCalledOnce();
});
