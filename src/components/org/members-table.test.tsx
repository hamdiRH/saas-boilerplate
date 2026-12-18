import { beforeEach, expect, test, vi } from 'vitest';

import { MembersTable } from '@/components/org/members-table';

import { renderWithIntl } from '../../../tests/utils/render';

const {
  leaveOrganization,
  refresh,
  removeMember,
  replace,
  toastError,
  toastSuccess,
  updateMemberRole,
} = vi.hoisted(() => ({
  leaveOrganization: vi.fn(),
  refresh: vi.fn(),
  removeMember: vi.fn(),
  replace: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  updateMemberRole: vi.fn(),
}));

vi.mock('@/actions/organization', () => ({
  leaveOrganization,
  removeMember,
  updateMemberRole,
}));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ refresh, replace }) }));
vi.mock('sonner', () => ({ toast: { error: toastError, success: toastSuccess } }));

const members = [
  {
    memberId: 'owner-id',
    name: 'Owner User',
    email: 'owner@example.com',
    role: 'owner',
    joinedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    memberId: 'admin-id',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    joinedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    memberId: 'member-id',
    name: 'Member User',
    email: 'member@example.com',
    role: 'member',
    joinedAt: '2026-01-03T00:00:00.000Z',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  leaveOrganization.mockResolvedValue({ data: { left: true }, ok: true });
  removeMember.mockResolvedValue({ data: { removed: true }, ok: true });
  updateMemberRole.mockResolvedValue({ data: { updated: true }, ok: true });
});

test('owners can manage non-owner roles but not their own role', async () => {
  const screen = await renderWithIntl(
    <MembersTable actorRole="owner" currentMemberId="owner-id" members={members} orgSlug="acme" />,
  );

  await expect.element(screen.getByRole('combobox', { name: 'Role: Admin User' })).toBeVisible();
  await expect.element(screen.getByRole('combobox', { name: 'Role: Member User' })).toBeVisible();
  expect(screen.getByRole('combobox', { name: 'Role: Owner User' }).elements()).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Leave organization' }).elements()).toHaveLength(1);
});

test('admins can change and remove only plain members', async () => {
  const screen = await renderWithIntl(
    <MembersTable actorRole="admin" currentMemberId="admin-id" members={members} orgSlug="acme" />,
  );

  await expect.element(screen.getByRole('combobox', { name: 'Role: Member User' })).toBeVisible();
  expect(screen.getByRole('combobox', { name: 'Role: Owner User' }).elements()).toHaveLength(0);
  expect(screen.getByRole('combobox', { name: 'Role: Admin User' }).elements()).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Remove' }).elements()).toHaveLength(1);
});

test('members see the directory and their own leave action without management controls', async () => {
  const screen = await renderWithIntl(
    <MembersTable
      actorRole="member"
      currentMemberId="member-id"
      members={members}
      orgSlug="acme"
    />,
  );

  expect(screen.getByRole('combobox').elements()).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Remove' }).elements()).toHaveLength(0);
  await expect.element(screen.getByRole('button', { name: 'Leave organization' })).toBeVisible();
});

test('removes a manageable member and refreshes the directory', async () => {
  const screen = await renderWithIntl(
    <MembersTable actorRole="owner" currentMemberId="owner-id" members={members} orgSlug="acme" />,
  );
  await screen.getByRole('button', { name: 'Remove' }).first().click();

  await vi.waitFor(() =>
    expect(removeMember).toHaveBeenCalledWith({ orgSlug: 'acme', memberId: 'admin-id' }),
  );
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
  expect(refresh).toHaveBeenCalledOnce();
});

test('filters the directory by search text and by role', async () => {
  const screen = await renderWithIntl(
    <MembersTable actorRole="owner" currentMemberId="owner-id" members={members} orgSlug="acme" />,
  );

  await screen.getByRole('textbox', { name: 'Search members' }).fill('admin@');
  expect(screen.getByRole('row').elements()).toHaveLength(2);
  await expect.element(screen.getByText('Admin User')).toBeVisible();

  await screen.getByRole('textbox', { name: 'Search members' }).fill('');
  await screen.getByRole('button', { name: 'Member', exact: true }).click();
  expect(screen.getByRole('row').elements()).toHaveLength(2);
  await expect.element(screen.getByText('Member User')).toBeVisible();

  await screen.getByRole('textbox', { name: 'Search members' }).fill('nobody');
  await expect.element(screen.getByText('No members match your filters.')).toBeVisible();
});
