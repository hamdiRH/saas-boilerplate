import { Building2, Fingerprint, KeyRound, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { ActivityTimeline } from '@/components/charts/activity-timeline';
import { AreaChart } from '@/components/charts/area-chart';
import { BarChart, BarList } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { DonutChart } from '@/components/charts/donut-chart';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { Stagger } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { requireAdmin } from '@/data/admin';
import { getPlatformAnalytics } from '@/data/analytics';
import { Link } from '@/i18n/navigation';
import { auditLabelKey } from '@/libs/audit-labels';
import { percentOf } from '@/libs/chart-geometry';

const DANGER_ACTIONS = new Set(['user.ban', 'user.sessions_revoke', 'org.delete']);

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function AdminOverviewContent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireAdmin();

  const [data, t, tAudit, format] = await Promise.all([
    getPlatformAnalytics(),
    getTranslations('admin.overview'),
    getTranslations('audit.actions'),
    getFormatter(),
  ]);
  const now = new Date();
  const dayLabels = data.days.map((day) =>
    format.dateTime(new Date(`${day}T00:00:00.000Z`), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  );
  const tCharts = await getTranslations('org.charts');
  const signedUp = data.signupsPerDay.reduce((sum, value) => sum + value, 0);
  const orgsCreated = data.orgsPerDay.reduce((sum, value) => sum + value, 0);
  const trendFor = (count: number) =>
    count > 0
      ? { direction: 'up' as const, label: tCharts('gained', { count }) }
      : { direction: 'flat' as const, label: tCharts('unchanged') };
  const { totals } = data;
  const actionLabel = (action: string) => {
    const key = auditLabelKey(action);
    return key ? tAudit(key) : action;
  };

  return (
    <Stagger className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        title={t('title')}
        description={t('description')}
        actions={
          <Link href="/admin/users" className={buttonVariants({ variant: 'outline' })}>
            <Users />
            {t('viewUsers')}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Users}
          label={t('stats.users')}
          value={totals.totalUsers}
          spark={data.usersTotal}
          trend={trendFor(signedUp)}
        />
        <StatCard
          icon={Building2}
          tone="info"
          label={t('stats.organizations')}
          value={totals.organizations}
          trend={trendFor(orgsCreated)}
        />
        <StatCard icon={KeyRound} tone="teal" label={t('stats.sessions')} value={totals.sessions} />
        <StatCard
          icon={Fingerprint}
          tone="success"
          label={t('stats.twoFactor')}
          value={totals.twoFactor}
          hint={`${percentOf(totals.twoFactor, totals.totalUsers)}%`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={t('growth.title')}
          description={t('growth.description')}
          action={<Badge variant="secondary">{tCharts('range')}</Badge>}
        >
          <AreaChart
            caption={t('growth.caption')}
            labels={dayLabels}
            tickLabels={dayLabels}
            series={[
              { key: 'users', label: t('growth.users'), tone: 'brand', values: data.usersTotal },
            ]}
          />
        </ChartCard>
        <ChartCard title={t('verification.title')} description={t('verification.description')}>
          <DonutChart
            caption={t('verification.caption')}
            centerLabel={t('verification.center')}
            emptyLabel={t('verification.empty')}
            className="lg:flex-col"
            slices={[
              {
                key: 'verified',
                label: t('verification.verified'),
                tone: 'success',
                value: totals.verified,
              },
              {
                key: 'unverified',
                label: t('verification.unverified'),
                tone: 'warning',
                value: totals.totalUsers - totals.verified,
              },
            ]}
          />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={t('signups.title')}
          description={t('signups.description')}
          action={<Badge variant="secondary">{tCharts('range')}</Badge>}
        >
          <BarChart
            caption={t('signups.caption')}
            seriesLabel={t('signups.series')}
            labels={dayLabels}
            tickLabels={dayLabels}
            values={data.signupsPerDay}
            tone="teal"
          />
        </ChartCard>
        <ChartCard title={t('methods.title')} description={t('methods.description')}>
          <BarList
            emptyLabel={t('methods.empty')}
            items={data.methods.map((method) => ({
              key: method.provider,
              label:
                method.provider === 'credential'
                  ? t('methods.credential')
                  : titleCase(method.provider),
              tone: 'info',
              value: method.total,
            }))}
          />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard title={t('topOrgs.title')} description={t('topOrgs.description')}>
          <BarList
            emptyLabel={t('topOrgs.empty')}
            items={data.topOrganizations.map((org) => ({
              key: org.id,
              label: org.name,
              value: org.members,
            }))}
          />
        </ChartCard>
        <ChartCard title={t('actions.title')} description={t('actions.description')}>
          <BarList
            emptyLabel={t('actions.empty')}
            items={data.actions.slice(0, 6).map((row) => ({
              key: row.action,
              label: actionLabel(row.action),
              tone: DANGER_ACTIONS.has(row.action) ? 'danger' : 'brand',
              value: row.total,
            }))}
          />
        </ChartCard>
        <ChartCard title={t('recent.title')} description={t('recent.description')}>
          <ActivityTimeline
            emptyLabel={t('recent.empty')}
            items={data.audits.slice(0, 5).map((row) => ({
              at: row.createdAt,
              description: row.actor ? t('recent.by', { actor: row.actor }) : undefined,
              icon: DANGER_ACTIONS.has(row.action) ? ShieldAlert : ShieldCheck,
              id: row.id,
              time: format.relativeTime(row.createdAt, now),
              title: actionLabel(row.action),
              tone: DANGER_ACTIONS.has(row.action) ? 'danger' : 'brand',
            }))}
          />
        </ChartCard>
      </div>
    </Stagger>
  );
}

export default function AdminPage(props: { params: Promise<{ locale: string }> }) {
  return (
    <Suspense fallback={null}>
      <AdminOverviewContent {...props} />
    </Suspense>
  );
}
