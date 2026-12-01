import { beforeEach, expect, test, vi } from 'vitest';

import { CreateOrganizationForm } from '@/components/org/create-organization-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { checkSlug, createOrganization, push, refresh, setActive } = vi.hoisted(() => ({
  checkSlug: vi.fn(),
  createOrganization: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  setActive: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: {
    organization: {
      checkSlug,
      create: createOrganization,
      setActive,
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  checkSlug.mockResolvedValue({ data: { status: true }, error: null });
  createOrganization.mockResolvedValue({
    data: { id: 'organization-id', slug: 'acme-inc' },
    error: null,
  });
  setActive.mockResolvedValue({ data: { id: 'session-id' }, error: null });
});

test('suggests a slug until the user edits it', async () => {
  const screen = await renderWithIntl(<CreateOrganizationForm />);
  const name = screen.getByLabelText('Organization name');
  const slug = screen.getByLabelText('URL name');

  await name.fill('Acme Inc.');
  await expect.element(slug).toHaveValue('acme-inc');
  await slug.fill('custom-name');
  await name.fill('Renamed Inc.');
  await expect.element(slug).toHaveValue('custom-name');
});

test('creates an organization, activates it and navigates to its workspace', async () => {
  const screen = await renderWithIntl(<CreateOrganizationForm />);
  await screen.getByLabelText('Organization name').fill('Acme Inc.');

  await vi.waitFor(() => {
    expect(checkSlug).toHaveBeenCalledWith({ slug: 'acme-inc' });
  });
  await screen.getByRole('button', { name: 'Create organization' }).click();

  await vi.waitFor(() => {
    expect(createOrganization).toHaveBeenCalledWith({ name: 'Acme Inc.', slug: 'acme-inc' });
  });
  expect(setActive).toHaveBeenCalledWith({ organizationId: 'organization-id' });
  expect(push).toHaveBeenCalledWith('/dashboard/acme-inc');
  expect(refresh).toHaveBeenCalledOnce();
});

test('disables submission when the server reports that a slug is taken', async () => {
  checkSlug.mockResolvedValue({
    data: null,
    error: { code: 'ORGANIZATION_SLUG_ALREADY_TAKEN' },
  });
  const screen = await renderWithIntl(<CreateOrganizationForm />);
  await screen.getByLabelText('Organization name').fill('Acme Inc.');

  await expect.element(screen.getByRole('button', { name: 'Create organization' })).toBeDisabled();
});
