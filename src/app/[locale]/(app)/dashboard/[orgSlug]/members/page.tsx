import { MailPlus, ShieldCheck, Users } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { MembersTable } from '@/components/org/members-table';
import { PendingInvitations } from '@/components/org/pending-invitations';
import { TransferOwnershipDialog } from '@/components/org/transfer-ownership-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        icon={Users}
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

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label={t('overview.stats.members')} value={members.length} />
        <StatCard
          icon={ShieldCheck}
          tone="info"
          label={t('members.admins')}
          value={members.filter((item) => item.role !== 'member').length}
        />
        {canInvite || canCancel ? (
          <StatCard
            icon={MailPlus}
            tone="warning"
            label={t('overview.stats.pending')}
            value={invitations.length}
          />
        ) : null}
      </div>

      <MembersTable
        orgSlug={orgSlug}
        currentMemberId={member.id}
        actorRole={member.role}
        members={members.map((item) => ({ ...item, joinedAt: item.joinedAt.toISOString() }))}
      />

      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('invitations.title')}</CardTitle>
            <CardDescription>{t('invitations.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <InviteMemberForm organizationId={org.id} roles={assignableRoles(member.role)} />
          </CardContent>
        </Card>
      ) : null}

      {canInvite || canCancel ? (
        <section className="space-y-3">
          <h2 className="font-heading font-medium">{t('invitations.pending')}</h2>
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
