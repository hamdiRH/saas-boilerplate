import { FolderKanban, FolderPlus, Search, SearchX } from 'lucide-react';
import type { Route } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { DonutChart } from '@/components/charts/donut-chart';
import { EmptyState } from '@/components/layout/empty-state';
import { FilterTabs } from '@/components/layout/filter-tabs';
import { IconTile } from '@/components/layout/icon-tile';
import { PageHeader } from '@/components/layout/page-header';
import { Lift, Stagger } from '@/components/motion/motion';
import { CreateProjectDialog } from '@/components/org/create-project-dialog';
import { Can } from '@/components/org/org-provider';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getOrgAnalytics } from '@/data/analytics';
import { requirePagePermission } from '@/data/authz';
import { tenantDb } from '@/data/tenant-db';
import { Link } from '@/i18n/navigation';
import { projectListQuerySchema } from '@/validations/project';

const PAGE_SIZE = 12;

type StatusFilter = 'active' | 'archived' | undefined;
type ViewMode = 'grid' | 'list';

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
  searchParams: Promise<{
    q?: string | string[];
    page?: string | string[];
    status?: string | string[];
    view?: string | string[];
  }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org } = await requirePagePermission(orgSlug, { project: ['read'] });

  const query = projectListQuerySchema.safeParse(await searchParams);
  if (!query.success) {
    notFound();
  }
  const { q, page: rawPage, status, view: rawView } = query.data;
  const page = rawPage ?? 1;
  const view: ViewMode = rawView ?? 'list';
  const [{ items, total }, analytics] = await Promise.all([
    tenantDb(org.id).projects.list({ search: q, status, page, pageSize: PAGE_SIZE }),
    getOrgAnalytics(org.id, true),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [t, tCharts, tEmpty, format] = await Promise.all([
    getTranslations('org.projects'),
    getTranslations('org.charts'),
    getTranslations('empty'),
    getFormatter(),
  ]);
  const counts = analytics.projectStatus;

  const href = (next: { page?: number; status?: StatusFilter; view?: ViewMode }) => {
    const nextStatus = 'status' in next ? next.status : status;
    const nextView = next.view ?? view;
    const search = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(nextView === 'list' ? {} : { view: nextView }),
      ...(next.page && next.page > 1 ? { page: String(next.page) } : {}),
    }).toString();
    return `/dashboard/${orgSlug}/projects${search ? `?${search}` : ''}`;
  };

  const dayLabels = analytics.days.map((day) =>
    format.dateTime(new Date(`${day}T00:00:00.000Z`), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  );
  const filtered = Boolean(q ?? status);
  const emptyState = filtered ? (
    <EmptyState
      icon={SearchX}
      title={tEmpty('search.title')}
      description={tEmpty('search.description', {
        query: q ?? t(status === 'archived' ? 'statusArchived' : 'statusActive'),
      })}
    />
  ) : (
    <EmptyState
      icon={FolderPlus}
      title={tEmpty('projects.title')}
      description={tEmpty('projects.description')}
      action={
        <Can request={{ project: ['create'] }}>
          <CreateProjectDialog orgSlug={orgSlug} triggerLabel={tEmpty('projects.action')} />
        </Can>
      }
    />
  );

  const gridView = (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <Lift
          key={item.id}
          className="surface hover:shadow-glow flex flex-col gap-3 rounded-2xl p-5"
          as="li"
        >
          <div className="flex items-start justify-between gap-3">
            <IconTile icon={FolderKanban} tone="info" />
            <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
              {item.status === 'active' ? t('statusActive') : t('statusArchived')}
            </Badge>
          </div>
          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/${orgSlug}/projects/${item.id}` as Route}
              className="font-heading font-medium hover:underline"
            >
              {item.name}
            </Link>
            {item.description ? (
              <p className="text-muted-foreground line-clamp-2 text-sm">{item.description}</p>
            ) : null}
          </div>
          <p className="text-muted-foreground text-xs">
            {t('createdOn', { date: format.dateTime(item.createdAt, { dateStyle: 'medium' }) })}
          </p>
        </Lift>
      ))}
    </ul>
  );
  const listView = (
    <ul className="surface divide-border divide-y rounded-xl">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-4 p-4">
          <IconTile icon={FolderKanban} tone="info" />
          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/${orgSlug}/projects/${item.id}` as Route}
              className="font-medium hover:underline"
            >
              {item.name}
            </Link>
            {item.description ? (
              <p className="text-muted-foreground truncate text-sm">{item.description}</p>
            ) : null}
          </div>
          <span className="text-muted-foreground hidden text-xs sm:block">
            {format.dateTime(item.createdAt, { dateStyle: 'medium' })}
          </span>
          <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
            {item.status === 'active' ? t('statusActive') : t('statusArchived')}
          </Badge>
        </li>
      ))}
    </ul>
  );
  const listing = view === 'grid' ? gridView : listView;
  const content = items.length === 0 ? emptyState : listing;

  return (
    <Stagger className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={FolderKanban}
        tone="info"
        title={t('title')}
        description={t('description')}
        actions={
          <Can request={{ project: ['create'] }}>
            <CreateProjectDialog orgSlug={orgSlug} />
          </Can>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={tCharts('projectActivity.title')}
          description={tCharts('projectActivity.description')}
          action={<Badge variant="secondary">{tCharts('range')}</Badge>}
        >
          <BarChart
            caption={tCharts('projectActivity.caption')}
            seriesLabel={tCharts('projectActivity.series')}
            labels={dayLabels}
            tickLabels={dayLabels}
            values={analytics.projectsPerDay}
            tone="info"
          />
        </ChartCard>
        <ChartCard
          title={tCharts('projectStatus.title')}
          description={tCharts('projectStatus.description')}
        >
          <DonutChart
            caption={tCharts('projectStatus.caption')}
            centerLabel={tCharts('projectStatus.center')}
            emptyLabel={tCharts('projectStatus.empty')}
            className="lg:flex-col"
            slices={[
              { key: 'active', label: t('statusActive'), tone: 'success', value: counts.active },
              {
                key: 'archived',
                label: t('statusArchived'),
                tone: 'warning',
                value: counts.archived,
              },
            ]}
          />
        </ChartCard>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label={t('filterLabel')}
          items={[
            {
              active: !status,
              count: counts.active + counts.archived,
              href: href({ status: undefined }),
              key: 'all',
              label: t('filterAll'),
            },
            {
              active: status === 'active',
              count: counts.active,
              href: href({ status: 'active' }),
              key: 'active',
              label: t('filterActive'),
            },
            {
              active: status === 'archived',
              count: counts.archived,
              href: href({ status: 'archived' }),
              key: 'archived',
              label: t('filterArchived'),
            },
          ]}
        />
        <FilterTabs
          label={t('viewLabel')}
          items={[
            {
              active: view === 'list',
              href: href({ view: 'list' }),
              key: 'list',
              label: t('viewList'),
            },
            {
              active: view === 'grid',
              href: href({ view: 'grid' }),
              key: 'grid',
              label: t('viewGrid'),
            },
          ]}
        />
      </div>

      <search aria-label={t('title')}>
        <form className="flex gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {view === 'grid' ? <input type="hidden" name="view" value="grid" /> : null}
          <div className="relative flex-1">
            <Search
              className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              name="q"
              defaultValue={q}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              variant="search"
            />
          </div>
          <Button type="submit" variant="outline">
            {t('searchPlaceholder')}
          </Button>
        </form>
      </search>

      {content}

      <nav className="flex items-center justify-between text-sm" aria-label={t('title')}>
        <span>{t('page', { page, pages })}</span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link
              href={href({ page: page - 1 }) as Route}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('previous')}
            </Link>
          ) : null}
          {page < pages ? (
            <Link
              href={href({ page: page + 1 }) as Route}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('next')}
            </Link>
          ) : null}
        </div>
      </nav>
    </Stagger>
  );
}
