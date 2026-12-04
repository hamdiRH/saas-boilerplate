import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MembersTable } from '@/components/org/members-table';
import { OrgSwitcher } from '@/components/org/org-switcher';
import { PendingInvitations } from '@/components/org/pending-invitations';

const members = [
  {
    memberId: 'm1',
    name: 'Olivia Owner',
    email: 'olivia@example.com',
    role: 'owner',
    joinedAt: '2026-01-10T10:00:00Z',
  },
  {
    memberId: 'm2',
    name: 'Adam Admin',
    email: 'adam@example.com',
    role: 'admin',
    joinedAt: '2026-02-01T10:00:00Z',
  },
  {
    memberId: 'm3',
    name: 'Mia Member',
    email: 'mia@example.com',
    role: 'member',
    joinedAt: '2026-03-15T10:00:00Z',
  },
];

const invitations = [
  {
    id: 'i1',
    email: 'new@example.com',
    role: 'member',
    expiresAt: '2099-01-01T00:00:00Z',
    expired: false,
  },
  {
    id: 'i2',
    email: 'late@example.com',
    role: 'admin',
    expiresAt: '2020-01-01T00:00:00Z',
    expired: true,
  },
];

const meta = {
  title: 'Org/Members',
  component: MembersTable,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof MembersTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AsOwner: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm1', actorRole: 'owner' },
};
export const AsAdmin: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm2', actorRole: 'admin' },
};
export const AsMember: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm3', actorRole: 'member' },
};

export const Switcher: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm1', actorRole: 'owner' },
  render: () => (
    <OrgSwitcher
      organizations={[
        { id: '1', name: 'Acme Inc', slug: 'acme' },
        { id: '2', name: 'Second Company', slug: 'second' },
      ]}
    />
  ),
};

export const InvitationsEmpty: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm1', actorRole: 'owner' },
  render: () => <PendingInvitations organizationId="1" canManage invitations={[]} />,
  parameters: { layout: 'padded' },
};

export const InvitationsPending: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm1', actorRole: 'owner' },
  render: () => <PendingInvitations organizationId="1" canManage invitations={invitations} />,
  parameters: { layout: 'padded' },
};

export const InvitationsReadOnly: Story = {
  args: { orgSlug: 'acme', members, currentMemberId: 'm1', actorRole: 'owner' },
  render: () => (
    <PendingInvitations organizationId="1" canManage={false} invitations={invitations} />
  ),
  parameters: { layout: 'padded' },
};
