import { beforeEach, expect, test, vi } from 'vitest';

import { PasskeysCard } from '@/components/account/passkeys-card';

import { renderWithIntl } from '../../../tests/utils/render';

const { addPasskey, deletePasskey, refresh, updatePasskey, usePasskeySupport, toastSuccess } =
  vi.hoisted(() => ({
    addPasskey: vi.fn(),
    deletePasskey: vi.fn(),
    refresh: vi.fn(),
    toastSuccess: vi.fn(),
    updatePasskey: vi.fn(),
    usePasskeySupport: vi.fn(),
  }));

vi.mock('@/actions/security', () => ({ deletePasskey }));
vi.mock('@/hooks/use-passkey-support', () => ({ usePasskeySupport }));
vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), refresh }) };
});
vi.mock('@/libs/auth-client', () => ({
  authClient: { passkey: { addPasskey, updatePasskey } },
}));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  usePasskeySupport.mockReturnValue(true);
  addPasskey.mockResolvedValue({ error: null });
  deletePasskey.mockResolvedValue({ ok: true, data: { deleted: true } });
  updatePasskey.mockResolvedValue({ error: null });
});

test('hides passkey management when the browser does not support passkeys', async () => {
  usePasskeySupport.mockReturnValue(false);
  const screen = await renderWithIntl(<PasskeysCard passkeys={[]} />);

  await expect.element(screen.getByText("This browser doesn't support passkeys.")).toBeVisible();
});

test('adds a named passkey and refreshes the list', async () => {
  const screen = await renderWithIntl(<PasskeysCard passkeys={[]} />);
  await screen.getByLabelText('Passkey name').fill('Work laptop');
  await screen.getByRole('button', { name: 'Add a passkey' }).click();

  await vi.waitFor(() => expect(addPasskey).toHaveBeenCalledWith({ name: 'Work laptop' }));
  expect(refresh).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});

test('shows a reauthentication notice when deleting a passkey requires a fresh session', async () => {
  deletePasskey.mockResolvedValue({
    ok: false,
    error: { code: 'REAUTH_REQUIRED', messageKey: 'security.reauth.title' },
  });
  const screen = await renderWithIntl(
    <PasskeysCard
      passkeys={[
        {
          id: 'key-1',
          name: 'Work laptop',
          backedUp: true,
          createdAt: null,
          deviceType: 'singleDevice',
        },
      ]}
    />,
  );
  await screen.getByRole('button', { name: 'Delete' }).click();

  await expect.element(screen.getByRole('alert')).toBeVisible();
  expect(deletePasskey).toHaveBeenCalledWith({ id: 'key-1' });
});

test('renames a passkey after validating its new name', async () => {
  const screen = await renderWithIntl(
    <PasskeysCard
      passkeys={[
        {
          id: 'key-1',
          name: 'Old name',
          backedUp: false,
          createdAt: null,
          deviceType: 'singleDevice',
        },
      ]}
    />,
  );
  await screen.getByRole('button', { name: 'Rename' }).click();
  await screen.getByLabelText('Passkey name').first().fill('New name');
  await screen.getByRole('button', { name: 'Save' }).click();

  await vi.waitFor(() =>
    expect(updatePasskey).toHaveBeenCalledWith({ id: 'key-1', name: 'New name' }),
  );
  expect(refresh).toHaveBeenCalledOnce();
});
