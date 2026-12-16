import { beforeEach, expect, test, vi } from 'vitest';

import { InviteMemberForm } from '@/components/org/invite-member-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { inviteMember, refresh } = vi.hoisted(() => ({
  inviteMember: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock('@/libs/auth-client', () => ({
  authClient: { organization: { inviteMember } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  inviteMember.mockResolvedValue({ data: { id: 'invitation-id' }, error: null });
});

test('rejects invalid email addresses without calling the auth client', async () => {
  const screen = await renderWithIntl(
    <InviteMemberForm organizationId="org-123" roles={['admin', 'member']} />,
  );
  await screen.getByLabelText('Email address').fill('not-an-email');
  await screen.getByRole('button', { name: 'Send invitation' }).click();

  await expect.element(screen.getByText('Enter a valid email address')).toBeVisible();
  expect(inviteMember).not.toHaveBeenCalled();
});

test('sends an invitation using the selected organization and default member role', async () => {
  const screen = await renderWithIntl(
    <InviteMemberForm organizationId="org-123" roles={['admin', 'member']} />,
  );
  await screen.getByLabelText('Email address').fill('new@example.com');
  await screen.getByRole('button', { name: 'Send invitation' }).click();

  await vi.waitFor(() =>
    expect(inviteMember).toHaveBeenCalledWith({
      email: 'new@example.com',
      organizationId: 'org-123',
      role: 'member',
    }),
  );
  expect(refresh).toHaveBeenCalledOnce();
});

test('shows a useful error when the invited email already has a pending invitation', async () => {
  inviteMember.mockResolvedValue({
    data: null,
    error: { code: 'USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION', status: 400 },
  });
  const screen = await renderWithIntl(
    <InviteMemberForm organizationId="org-123" roles={['admin', 'member']} />,
  );
  await screen.getByLabelText('Email address').fill('new@example.com');
  await screen.getByRole('button', { name: 'Send invitation' }).click();

  await expect
    .element(screen.getByText('This person already has a pending invitation.'))
    .toBeVisible();
  expect(refresh).not.toHaveBeenCalled();
});

test('renders invitation controls in French', async () => {
  const screen = await renderWithIntl(
    <InviteMemberForm organizationId="org-123" roles={['member']} />,
    { locale: 'fr' },
  );

  await expect.element(screen.getByRole('button', { name: "Envoyer l'invitation" })).toBeVisible();
});

test('reports a failed invitation email and refreshes the pending list', async () => {
  inviteMember.mockResolvedValue({
    data: null,
    error: { code: 'INVITATION_EMAIL_FAILED', status: 502 },
  });
  const screen = await renderWithIntl(
    <InviteMemberForm organizationId="org-123" roles={['admin', 'member']} />,
  );
  await screen.getByLabelText('Email address').fill('new@example.com');
  await screen.getByRole('button', { name: 'Send invitation' }).click();

  await expect
    .element(
      screen.getByText(
        'The invitation was created, but the email could not be sent. Try inviting again, or contact support.',
      ),
    )
    .toBeVisible();
  expect(refresh).toHaveBeenCalledOnce();
});
