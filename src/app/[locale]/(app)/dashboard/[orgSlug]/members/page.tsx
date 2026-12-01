import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { MembersTable } from '@/components/org/members-table';
import { PendingInvitations } from '@/components/org/pending-invitations';
import { TransferOwnershipDialog } from '@/components/org/transfer-ownership-dialog';
import { requireOrgMember } from '@/data/authz';
import { getMembers, getPendingInvitations } from '@/data/organizations';
import { assignableRoles } from '@/libs/org-members';
import { hasPermission } from '@/libs/permissions';

export default async function MembersPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requireOrgMember(orgSlug);
  const [members, t] = await Promise.all([getMembers(org.id), getTranslations('org')]);
  const canInvite = hasPermission(member.role, { invitation: ['create'] });
  const canCancel = hasPermission(member.role, { invitation: ['cancel'] });
  const invitations = canInvite || canCancel ? await getPendingInvitations(org.id) : [];
  const now = new Date();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title={t('members.title')}
        description={t('members.description')}
        actions={
          hasPermission(member.role, { organization: ['delete'] }) ? (
            <TransferOwnershipDialog
              orgSlug={orgSlug}
              candidates={members
                .filter((item) => item.memberId !== member.id)
                .map((item) => ({
                  memberId: item.memberId,
                  label: `${item.name || item.email} (${item.email})`,
                }))}
            />
          ) : null
        }
      />

      <MembersTable
        orgSlug={orgSlug}
        currentMemberId={member.id}
        actorRole={member.role}
        members={members.map((item) => ({ ...item, joinedAt: item.joinedAt.toISOString() }))}
      />

      {canInvite ? (
        <section className="space-y-4">
          <h2 className="text-lg font-medium">{t('invitations.title')}</h2>
          <InviteMemberForm organizationId={org.id} roles={assignableRoles(member.role)} />
        </section>
      ) : null}

      {canInvite || canCancel ? (
        <section className="space-y-3">
          <h3 className="font-medium">{t('invitations.pending')}</h3>
          <PendingInvitations
            organizationId={org.id}
            canManage={canCancel}
            invitations={invitations.map((item) => ({
              ...item,
              expiresAt: item.expiresAt.toISOString(),
              expired: item.expiresAt.getTime() <= now.getTime(),
            }))}
          />
        </section>
      ) : null}
    </div>
  );
}
