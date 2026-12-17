import { FolderKanban, FolderPlus, Search, SearchX } from 'lucide-react';
import type { Route } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { EmptyState } from '@/components/layout/empty-state';
import { IconTile } from '@/components/layout/icon-tile';
import { PageHeader } from '@/components/layout/page-header';
import { CreateProjectDialog } from '@/components/org/create-project-dialog';
import { Can } from '@/components/org/org-provider';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePagePermission } from '@/data/authz';
import { tenantDb } from '@/data/tenant-db';
import { Link } from '@/i18n/navigation';
import { projectListQuerySchema } from '@/validations/project';

const PAGE_SIZE = 10;

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org } = await requirePagePermission(orgSlug, { project: ['read'] });

  const query = projectListQuerySchema.safeParse(await searchParams);
  if (!query.success) {
    notFound();
  }
  const { q, page: rawPage } = query.data;
  const page = rawPage ?? 1;
  const { items, total } = await tenantDb(org.id).projects.list({
    search: q,
    page,
    pageSize: PAGE_SIZE,
  });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [t, tEmpty] = await Promise.all([
    getTranslations('org.projects'),
    getTranslations('empty'),
  ]);

  const pageHref = (target: number) =>
    `/dashboard/${orgSlug}/projects?${new URLSearchParams({
      ...(q ? { q } : {}),
      page: String(target),
    })}` as Route;
  const emptyState = q ? (
    <EmptyState
      icon={SearchX}
      title={tEmpty('search.title')}
      description={tEmpty('search.description', { query: q })}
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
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

      <search aria-label={t('title')}>
        <form className="flex gap-2">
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

      {items.length === 0 ? (
        emptyState
      ) : (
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
              <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
                {item.status === 'active' ? t('statusActive') : t('statusArchived')}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <nav className="flex items-center justify-between text-sm" aria-label={t('title')}>
        <span>{t('page', { page, pages })}</span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('previous')}
            </Link>
          ) : null}
          {page < pages ? (
            <Link
              href={pageHref(page + 1)}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('next')}
            </Link>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
