import { beforeEach, expect, test, vi } from 'vitest';

import { PendingInvitations } from '@/components/org/pending-invitations';

import { renderWithIntl } from '../../../tests/utils/render';

const { cancelInvitation, inviteMember, refresh } = vi.hoisted(() => ({
  cancelInvitation: vi.fn(),
  inviteMember: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: { organization: { cancelInvitation, inviteMember } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  cancelInvitation.mockResolvedValue({ data: { invitationId: 'invitation-id' }, error: null });
  inviteMember.mockResolvedValue({ data: { id: 'invitation-id' }, error: null });
});

test('shows expiry and role and supports resending and revoking invitations', async () => {
  const screen = await renderWithIntl(
    <PendingInvitations
      canManage
      organizationId="org-123"
      invitations={[
        {
          id: 'invitation-id',
          email: 'member@example.com',
          role: 'owner',
          expiresAt: '2000-01-01T00:00:00.000Z',
          expired: true,
        },
      ]}
    />,
  );

  await expect.element(screen.getByText('Expired')).toBeVisible();
  await expect.element(screen.getByText('Owner')).toBeVisible();
  await screen.getByRole('button', { name: 'Resend' }).click();
  await vi.waitFor(() =>
    expect(inviteMember).toHaveBeenCalledWith({
      email: 'member@example.com',
      role: 'admin',
      organizationId: 'org-123',
      resend: true,
    }),
  );

  await screen.getByRole('button', { name: 'Revoke' }).click();
  await vi.waitFor(() =>
    expect(cancelInvitation).toHaveBeenCalledWith({ invitationId: 'invitation-id' }),
  );
  expect(refresh).toHaveBeenCalledTimes(2);
});

test('hides invitation actions from viewers without management access', async () => {
  const screen = await renderWithIntl(
    <PendingInvitations
      canManage={false}
      organizationId="org-123"
      invitations={[
        {
          id: 'invitation-id',
          email: 'member@example.com',
          role: 'member',
          expiresAt: '2000-01-01T00:00:00.000Z',
          expired: true,
        },
      ]}
    />,
  );

  expect(screen.getByRole('button', { name: 'Resend' }).query()).toBeNull();
  expect(screen.getByRole('button', { name: 'Revoke' }).query()).toBeNull();
});
