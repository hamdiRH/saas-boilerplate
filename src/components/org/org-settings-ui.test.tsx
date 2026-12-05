import { beforeEach, expect, test, vi } from 'vitest';

import { DeleteOrganizationForm } from '@/components/org/delete-organization-form';
import { OrgSettingsForm } from '@/components/org/org-settings-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { deleteOrganization, refresh, replace, toastSuccess, updateOrganization } = vi.hoisted(
  () => ({
    deleteOrganization: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    toastSuccess: vi.fn(),
    updateOrganization: vi.fn(),
  }),
);

vi.mock('@/actions/organization', () => ({ deleteOrganization }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ refresh, replace }) }));
vi.mock('@/libs/auth-client', () => ({
  authClient: { organization: { update: updateOrganization } },
}));
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  deleteOrganization.mockResolvedValue({ data: { deleted: true }, ok: true });
  updateOrganization.mockResolvedValue({ data: { id: 'org-id' }, error: null });
});

test('updates the organization name and slug, then replaces the old settings URL', async () => {
  const screen = await renderWithIntl(
    <OrgSettingsForm org={{ id: 'org-id', name: 'Acme Inc.', slug: 'acme' }} />,
  );
  await screen.getByLabelText('Name').fill('Acme North');
  await screen.getByLabelText('URL name').fill('acme-north');
  await screen.getByRole('button', { name: 'Save changes' }).click();

  await vi.waitFor(() => {
    expect(updateOrganization).toHaveBeenCalledWith({
      data: { name: 'Acme North', slug: 'acme-north' },
      organizationId: 'org-id',
    });
  });
  expect(replace).toHaveBeenCalledWith('/dashboard/acme-north/settings');
  expect(refresh).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});

test('keeps deletion disabled until the exact organization name is entered', async () => {
  const screen = await renderWithIntl(
    <DeleteOrganizationForm orgSlug="acme" orgName="Acme Inc." />,
  );
  await screen.getByRole('button', { name: 'Delete organization' }).click();

  const dialog = screen.getByRole('dialog');
  const submit = dialog.getByRole('button', { name: 'Delete permanently' });
  await expect.element(submit).toBeDisabled();
  await dialog.getByLabelText('Organization name').fill('Acme');
  await expect.element(submit).toBeDisabled();
  await dialog.getByLabelText('Organization name').fill('Acme Inc.');
  await expect.element(submit).toBeEnabled();
  expect(deleteOrganization).not.toHaveBeenCalled();
});
