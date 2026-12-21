import { MailPlus, ShieldCheck, Users } from 'lucide-react';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { DonutChart } from '@/components/charts/donut-chart';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { Stagger } from '@/components/motion/motion';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { MembersTable } from '@/components/org/members-table';
import { PendingInvitations } from '@/components/org/pending-invitations';
import { TransferOwnershipDialog } from '@/components/org/transfer-ownership-dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getOrgAnalytics } from '@/data/analytics';
import { requireOrgMember } from '@/data/authz';
import { getMembers, getPendingInvitations } from '@/data/organizations';
import { assignableRoles, displayRole } from '@/libs/org-members';
import { hasPermission } from '@/libs/permissions';

export default async function MembersPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requireOrgMember(orgSlug);
  const canReadProjects = hasPermission(member.role, { project: ['read'] });
  const [members, t, tCharts, analytics, format] = await Promise.all([
    getMembers(org.id),
    getTranslations('org'),
    getTranslations('org.charts'),
    getOrgAnalytics(org.id, canReadProjects),
    getFormatter(),
  ]);
  const dayLabels = analytics.days.map((day) =>
    format.dateTime(new Date(`${day}T00:00:00.000Z`), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  );
  const roleCounts = { admin: 0, member: 0, owner: 0 };
  for (const item of members) {
    roleCounts[displayRole(item.role)] += 1;
  }
  const joinedRecently = analytics.joinsPerDay.reduce((sum, value) => sum + value, 0);
  const canInvite = hasPermission(member.role, { invitation: ['create'] });
  const canCancel = hasPermission(member.role, { invitation: ['cancel'] });
  const invitations = canInvite || canCancel ? await getPendingInvitations(org.id) : [];
  const now = new Date();

  return (
    <Stagger className="mx-auto max-w-7xl space-y-6">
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
        <StatCard
          icon={Users}
          label={t('overview.stats.members')}
          value={members.length}
          spark={analytics.membersTotal}
          trend={
            joinedRecently > 0
              ? { direction: 'up', label: tCharts('gained', { count: joinedRecently }) }
              : { direction: 'flat', label: tCharts('unchanged') }
          }
        />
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

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard title={tCharts('roles.title')} description={tCharts('roles.description')}>
          <DonutChart
            caption={tCharts('roles.caption')}
            centerLabel={tCharts('roles.center')}
            emptyLabel={tCharts('roles.empty')}
            className="lg:flex-col"
            slices={[
              { key: 'owner', label: t('roles.owner'), tone: 'brand', value: roleCounts.owner },
              { key: 'admin', label: t('roles.admin'), tone: 'info', value: roleCounts.admin },
              { key: 'member', label: t('roles.member'), tone: 'teal', value: roleCounts.member },
            ]}
          />
        </ChartCard>
        <ChartCard
          title={tCharts('joins.title')}
          description={tCharts('joins.description')}
          action={<Badge variant="secondary">{tCharts('range')}</Badge>}
        >
          <BarChart
            caption={tCharts('joins.caption')}
            seriesLabel={tCharts('joins.series')}
            labels={dayLabels}
            tickLabels={dayLabels}
            values={analytics.joinsPerDay}
          />
        </ChartCard>
        {canInvite || canCancel ? (
          <ChartCard
            title={tCharts('invitations.title')}
            description={tCharts('invitations.description')}
          >
            <DonutChart
              caption={tCharts('invitations.caption')}
              centerLabel={tCharts('invitations.center')}
              emptyLabel={tCharts('invitations.empty')}
              className="lg:flex-col"
              slices={[
                {
                  key: 'pending',
                  label: tCharts('invitations.pending'),
                  tone: 'warning',
                  value: analytics.invitations.pending,
                },
                {
                  key: 'accepted',
                  label: tCharts('invitations.accepted'),
                  tone: 'success',
                  value: analytics.invitations.accepted,
                },
                {
                  key: 'canceled',
                  label: tCharts('invitations.canceled'),
                  tone: 'info',
                  value: analytics.invitations.canceled,
                },
                {
                  key: 'rejected',
                  label: tCharts('invitations.rejected'),
                  tone: 'danger',
                  value: analytics.invitations.rejected,
                },
              ]}
            />
          </ChartCard>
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
    </Stagger>
  );
}
