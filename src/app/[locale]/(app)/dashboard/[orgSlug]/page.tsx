import {
  Crown,
  FolderKanban,
  MailPlus,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Route } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { AreaChart } from '@/components/charts/area-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { DonutChart } from '@/components/charts/donut-chart';
import type { DonutSlice } from '@/components/charts/donut-chart';
import { IconTile } from '@/components/layout/icon-tile';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { Stagger } from '@/components/motion/motion';
import { OrgActivityCard } from '@/components/org/org-activity-card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getOrgAnalytics } from '@/data/analytics';
import { requireOrgMember } from '@/data/authz';
import { getMembers, getPendingInvitations } from '@/data/organizations';
import { tenantDb } from '@/data/tenant-db';
import { Link } from '@/i18n/navigation';
import { displayRole } from '@/libs/org-members';
import { hasPermission } from '@/libs/permissions';

const PREVIEW_LIMIT = 5;

type RoleKey = 'owner' | 'admin' | 'member';

export default async function OrgOverviewPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requireOrgMember(orgSlug);
  const [t, tCharts, format] = await Promise.all([
    getTranslations('org'),
    getTranslations('org.charts'),
    getFormatter(),
  ]);
  const canReadProjects = hasPermission(member.role, { project: ['read'] });
  const canInvite = hasPermission(member.role, { invitation: ['create'] });
  const [members, projects, pending, analytics] = await Promise.all([
    getMembers(org.id),
    canReadProjects
      ? tenantDb(org.id).projects.list({ page: 1, pageSize: PREVIEW_LIMIT })
      : { items: [], total: 0 },
    canInvite ? getPendingInvitations(org.id) : [],
    getOrgAnalytics(org.id, canReadProjects),
  ]);
  const role = t(`roles.${member.role as RoleKey}`);
  const base = `/dashboard/${orgSlug}`;

  const dayLabels = analytics.days.map((day) =>
    format.dateTime(new Date(`${day}T00:00:00.000Z`), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  );
  const joinedRecently = analytics.joinsPerDay.reduce((sum, value) => sum + value, 0);
  const projectsRecently = analytics.projectsPerDay.reduce((sum, value) => sum + value, 0);
  const trendFor = (count: number) =>
    count > 0
      ? { direction: 'up' as const, label: tCharts('gained', { count }) }
      : { direction: 'flat' as const, label: tCharts('unchanged') };

  const roleCounts: Record<RoleKey, number> = { admin: 0, member: 0, owner: 0 };
  for (const item of members) {
    const key = displayRole(item.role);
    roleCounts[key] += 1;
  }
  const roleSlices: DonutSlice[] = [
    { key: 'owner', label: t('roles.owner'), tone: 'brand', value: roleCounts.owner },
    { key: 'admin', label: t('roles.admin'), tone: 'info', value: roleCounts.admin },
    { key: 'member', label: t('roles.member'), tone: 'teal', value: roleCounts.member },
  ];

  return (
    <Stagger className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={Crown}
        badge={<Badge>{role}</Badge>}
        title={t('overview.welcome', { org: org.name })}
        description={t('overview.role', { role })}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Users}
          label={t('overview.stats.members')}
          value={members.length}
          spark={analytics.membersTotal}
          trend={trendFor(joinedRecently)}
        />
        {canReadProjects ? (
          <StatCard
            icon={FolderKanban}
            tone="info"
            label={t('overview.stats.projects')}
            value={projects.total}
            spark={analytics.projectsTotal}
            trend={trendFor(projectsRecently)}
          />
        ) : null}
        {canInvite ? (
          <StatCard
            icon={MailPlus}
            tone="warning"
            label={t('overview.stats.pending')}
            value={pending.length}
          />
        ) : null}
        <StatCard icon={ShieldCheck} tone="success" label={t('overview.stats.role')} value={role} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={tCharts('memberGrowth.title')}
          description={tCharts('memberGrowth.description')}
          action={<Badge variant="secondary">{tCharts('range')}</Badge>}
        >
          <AreaChart
            caption={tCharts('memberGrowth.caption')}
            labels={dayLabels}
            tickLabels={dayLabels}
            series={[
              {
                key: 'members',
                label: tCharts('memberGrowth.members'),
                tone: 'brand',
                values: analytics.membersTotal,
              },
              ...(canReadProjects
                ? [
                    {
                      key: 'projects',
                      label: tCharts('memberGrowth.projects'),
                      tone: 'info' as const,
                      values: analytics.projectsTotal,
                    },
                  ]
                : []),
            ]}
          />
        </ChartCard>

        <ChartCard title={tCharts('roles.title')} description={tCharts('roles.description')}>
          <DonutChart
            caption={tCharts('roles.caption')}
            centerLabel={tCharts('roles.center')}
            emptyLabel={tCharts('roles.empty')}
            slices={roleSlices}
            className="lg:flex-col"
          />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Suspense fallback={null}>
          <OrgActivityCard
            className="lg:col-span-2"
            organizationId={org.id}
            includeProjects={canReadProjects}
            includeInvitations={canInvite}
          />
        </Suspense>

        <div className="space-y-6">
          {canReadProjects ? (
            <Card>
              <CardHeader>
                <CardTitle>{t('overview.recent.title')}</CardTitle>
                <CardAction>
                  <Link
                    href={`${base}/projects` as Route}
                    className="text-brand text-sm font-medium hover:underline"
                  >
                    {t('overview.recent.viewAll')}
                  </Link>
                </CardAction>
              </CardHeader>
              <CardContent>
                {projects.items.length === 0 ? (
                  <p className="text-muted-foreground text-sm">{t('overview.recent.empty')}</p>
                ) : (
                  <ul className="space-y-3">
                    {projects.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3">
                        <IconTile icon={FolderKanban} tone="info" size="sm" />
                        <Link
                          href={`${base}/projects/${item.id}` as Route}
                          className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                        >
                          {item.name}
                        </Link>
                        <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
                          {item.status === 'active'
                            ? t('projects.statusActive')
                            : t('projects.statusArchived')}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>{t('overview.actions.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {canInvite ? (
                  <Link
                    href={`${base}/members` as Route}
                    className={buttonVariants({ variant: 'outline' })}
                  >
                    <UserPlus />
                    {t('overview.actions.invite')}
                  </Link>
                ) : null}
                <Link
                  href={`${base}/projects` as Route}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  <FolderKanban />
                  {t('overview.actions.projects')}
                </Link>
                <Link
                  href={`${base}/settings` as Route}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  <Settings />
                  {t('overview.actions.settings')}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Stagger>
  );
}
