import { Search, ShieldCheck, UserSearch, UserX, Users } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { z } from 'zod';

import { EmptyState } from '@/components/layout/empty-state';
import { FilterTabs } from '@/components/layout/filter-tabs';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { Stagger } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requireAdmin } from '@/data/admin';
import { adminSearchUsers } from '@/data/admin-pages';
import { Link } from '@/i18n/navigation';

const PAGE_SIZE = 20;
const searchParamsSchema = z.object({
  q: z.string().trim().max(200).optional(),
  role: z.enum(['admin', 'user']).optional(),
  status: z.enum(['active', 'banned']).optional(),
  page: z
    .string()
    .regex(/^\d{1,5}$/u)
    .optional(),
});

interface AdminUsersPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string; role?: string; status?: string }>;
}

async function AdminUsersContent({ params, searchParams }: AdminUsersPageProps) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireAdmin();

  const parsedSearchParams = searchParamsSchema.safeParse(await searchParams);
  if (!parsedSearchParams.success) {
    notFound();
  }
  const { q: rawQuery, page: rawPage, role, status } = parsedSearchParams.data;
  const query = rawQuery || undefined;
  const page = Math.max(1, Number(rawPage ?? '1'));
  const [{ items, total }, admins, banned] = await Promise.all([
    adminSearchUsers({
      search: query,
      role,
      banned: status === undefined ? undefined : status === 'banned',
      page,
      pageSize: PAGE_SIZE,
    }),
    adminSearchUsers({ role: 'admin', page: 1, pageSize: 1 }),
    adminSearchUsers({ banned: true, page: 1, pageSize: 1 }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [t, tEmpty] = await Promise.all([
    getTranslations('admin.users'),
    getTranslations('empty.users'),
  ]);

  const href = (next: {
    page?: number;
    role?: 'admin' | 'user' | null;
    status?: 'active' | 'banned' | null;
  }) => {
    const nextRole = next.role === undefined ? role : next.role;
    const nextStatus = next.status === undefined ? status : next.status;
    const search = new URLSearchParams({
      ...(query ? { q: query } : {}),
      ...(nextRole ? { role: nextRole } : {}),
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(next.page && next.page > 1 ? { page: String(next.page) } : {}),
    }).toString();
    return `/admin/users${search ? `?${search}` : ''}`;
  };

  return (
    <Stagger className="space-y-6">
      <PageHeader icon={ShieldCheck} title={t('title')} description={t('description')} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label={t('title')} value={total} />
        <StatCard icon={ShieldCheck} label={t('filterAdmins')} value={admins.total} tone="info" />
        <StatCard icon={UserX} label={t('filterBanned')} value={banned.total} tone="danger" />
      </div>

      <div className="flex flex-wrap gap-3">
        <FilterTabs
          label={t('filterRole')}
          items={[
            { active: !role, href: href({ role: null }), key: 'all', label: t('filterAll') },
            {
              active: role === 'admin',
              href: href({ role: 'admin' }),
              key: 'admin',
              label: t('filterAdmins'),
            },
            {
              active: role === 'user',
              href: href({ role: 'user' }),
              key: 'user',
              label: t('filterUsersOnly'),
            },
          ]}
        />
        <FilterTabs
          label={t('filterStatus')}
          items={[
            { active: !status, href: href({ status: null }), key: 'all', label: t('filterAll') },
            {
              active: status === 'active',
              href: href({ status: 'active' }),
              key: 'active',
              label: t('filterActive'),
            },
            {
              active: status === 'banned',
              href: href({ status: 'banned' }),
              key: 'banned',
              label: t('filterBanned'),
            },
          ]}
        />
      </div>

      <search>
        <form className="flex gap-2">
          {role ? <input type="hidden" name="role" value={role} /> : null}
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <div className="relative flex-1">
            <Search
              className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              name="q"
              defaultValue={query}
              maxLength={200}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              variant="search"
            />
          </div>
          <Button type="submit" variant="outline">
            {t('search')}
          </Button>
        </form>
      </search>

      {items.length === 0 ? (
        <EmptyState icon={UserSearch} title={tEmpty('title')} description={tEmpty('description')} />
      ) : (
        <div className="surface overflow-x-auto rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs tracking-wide uppercase">
              <tr>
                <th className="p-3 text-start font-medium">{t('name')}</th>
                <th className="p-3 text-start font-medium">{t('role')}</th>
                <th className="p-3 text-start font-medium">{t('status')}</th>
                <th className="p-3" aria-label={t('actions')} />
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                  <td className="p-3">
                    <p className="font-medium">{row.name || row.email}</p>
                    <p className="text-muted-foreground text-xs">{row.email}</p>
                  </td>
                  <td className="p-3">
                    <Badge variant={row.role === 'admin' ? 'default' : 'secondary'}>
                      {row.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <Badge variant={row.banned ? 'destructive' : 'success'}>
                      {row.banned ? t('banned') : t('active')}
                    </Badge>
                  </td>
                  <td className="p-3 text-end">
                    <Button
                      render={<Link href={`/admin/users/${row.id}`} />}
                      nativeButton={false}
                      size="sm"
                      variant="outline"
                    >
                      {t('view')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav className="flex items-center justify-between text-sm" aria-label={t('pagination')}>
        <span>{t('page', { page, pages })}</span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Button
              render={<Link href={href({ page: page - 1 })} />}
              nativeButton={false}
              size="sm"
              variant="outline"
            >
              {t('previous')}
            </Button>
          ) : null}
          {page < pages ? (
            <Button
              render={<Link href={href({ page: page + 1 })} />}
              nativeButton={false}
              size="sm"
              variant="outline"
            >
              {t('next')}
            </Button>
          ) : null}
        </div>
      </nav>
    </Stagger>
  );
}

export default function AdminUsersPage(props: AdminUsersPageProps) {
  return <AdminUsersContent {...props} />;
}
