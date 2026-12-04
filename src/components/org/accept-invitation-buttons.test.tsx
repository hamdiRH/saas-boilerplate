import { beforeEach, expect, test, vi } from 'vitest';

import { AcceptInvitationButtons } from '@/components/org/accept-invitation-buttons';

import { renderWithIntl } from '../../../tests/utils/render';

const { acceptInvitation, push, refresh, rejectInvitation, setActive } = vi.hoisted(() => ({
  acceptInvitation: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  rejectInvitation: vi.fn(),
  setActive: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: {
    organization: { acceptInvitation, rejectInvitation, setActive },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  acceptInvitation.mockResolvedValue({
    data: { member: { organizationId: 'org-123' } },
    error: null,
  });
  rejectInvitation.mockResolvedValue({ data: { invitationId: 'invitation-123' }, error: null });
  setActive.mockResolvedValue({ data: { id: 'session-id' }, error: null });
});

test('accepts an invitation, activates the organization, and navigates to it', async () => {
  const screen = await renderWithIntl(
    <AcceptInvitationButtons invitationId="invitation-123" orgName="Acme" orgSlug="acme" />,
  );
  await screen.getByRole('button', { name: 'Accept invitation' }).click();

  await vi.waitFor(() =>
    expect(acceptInvitation).toHaveBeenCalledWith({ invitationId: 'invitation-123' }),
  );
  expect(setActive).toHaveBeenCalledWith({ organizationId: 'org-123' });
  expect(push).toHaveBeenCalledWith('/dashboard/acme');
  expect(refresh).toHaveBeenCalledOnce();
});

test('declines an invitation and returns to the dashboard', async () => {
  const screen = await renderWithIntl(
    <AcceptInvitationButtons invitationId="invitation-123" orgName="Acme" orgSlug="acme" />,
  );
  await screen.getByRole('button', { name: 'Decline' }).click();

  await vi.waitFor(() =>
    expect(rejectInvitation).toHaveBeenCalledWith({ invitationId: 'invitation-123' }),
  );
  expect(push).toHaveBeenCalledWith('/dashboard');
  expect(refresh).toHaveBeenCalledOnce();
});

test('shows an invitation error instead of navigating when acceptance fails', async () => {
  acceptInvitation.mockResolvedValue({
    data: null,
    error: { code: 'INVITATION_NOT_FOUND', status: 404 },
  });
  const screen = await renderWithIntl(
    <AcceptInvitationButtons invitationId="invitation-123" orgName="Acme" orgSlug="acme" />,
  );
  await screen.getByRole('button', { name: 'Accept invitation' }).click();

  await expect.element(screen.getByText('This invitation is no longer valid.')).toBeVisible();
  expect(push).not.toHaveBeenCalled();
});
