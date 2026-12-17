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
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { IconTile } from '@/components/layout/icon-tile';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/layout/stat-card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireOrgMember } from '@/data/authz';
import { getMembers, getPendingInvitations } from '@/data/organizations';
import { tenantDb } from '@/data/tenant-db';
import { Link } from '@/i18n/navigation';
import { hasPermission } from '@/libs/permissions';

const PREVIEW_LIMIT = 5;

function initials(name: string) {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export default async function OrgOverviewPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requireOrgMember(orgSlug);
  const t = await getTranslations('org');
  const canReadProjects = hasPermission(member.role, { project: ['read'] });
  const canInvite = hasPermission(member.role, { invitation: ['create'] });
  const [members, projects, pending] = await Promise.all([
    getMembers(org.id),
    canReadProjects
      ? tenantDb(org.id).projects.list({ page: 1, pageSize: PREVIEW_LIMIT })
      : { items: [], total: 0 },
    canInvite ? getPendingInvitations(org.id) : [],
  ]);
  const role = t(`roles.${member.role as 'owner' | 'admin' | 'member'}`);
  const base = `/dashboard/${orgSlug}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        icon={Crown}
        badge={<Badge>{role}</Badge>}
        title={t('overview.welcome', { org: org.name })}
        description={t('overview.role', { role })}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label={t('overview.stats.members')} value={members.length} />
        {canReadProjects ? (
          <StatCard
            icon={FolderKanban}
            tone="info"
            label={t('overview.stats.projects')}
            value={projects.total}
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

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{t('overview.team.title')}</CardTitle>
            <CardAction>
              <Link
                href={`${base}/members` as Route}
                className="text-brand text-sm font-medium hover:underline"
              >
                {t('overview.team.viewAll')}
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ul className="divide-border divide-y">
              {members.slice(0, PREVIEW_LIMIT).map((item) => (
                <li key={item.memberId} className="flex items-center gap-3 py-3">
                  <Avatar className="size-9">
                    <AvatarFallback variant="brand">
                      {initials(item.name || item.email) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name || item.email}</p>
                    <p className="text-muted-foreground truncate text-xs">{item.email}</p>
                  </div>
                  <Badge variant={item.role === 'member' ? 'secondary' : 'default'}>
                    {t(`roles.${item.role as 'owner' | 'admin' | 'member'}`)}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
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
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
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
    </div>
  );
}
