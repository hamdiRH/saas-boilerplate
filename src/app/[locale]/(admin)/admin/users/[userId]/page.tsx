import { UserRound } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { UserActions } from '@/components/admin/user-actions';
import { PageHeader } from '@/components/layout/page-header';
import { Stagger } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { requireAdmin } from '@/data/admin';
import { adminFindUser, adminListSessions } from '@/data/admin-pages';
import { Link } from '@/i18n/navigation';
import { isPlatformAdmin } from '@/libs/platform-admin';
import { describeUserAgent } from '@/utils/user-agent';

interface AdminUserPageProps {
  params: Promise<{ locale: string; userId: string }>;
}

async function AdminUserContent({ params }: AdminUserPageProps) {
  const { locale, userId } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const adminSession = await requireAdmin();

  const target = await adminFindUser(userId);
  if (!target) {
    notFound();
  }
  const sessions = await adminListSessions(userId);
  const t = await getTranslations('admin');

  return (
    <Stagger className="mx-auto max-w-2xl space-y-6">
      <Button render={<Link href="/admin/users" />} nativeButton={false} variant="ghost" size="sm">
        {t('user.back')}
      </Button>

      <PageHeader icon={UserRound} title={target.name || target.email} description={target.email} />

      <div className="flex gap-2">
        <Badge variant={target.role === 'admin' ? 'default' : 'secondary'}>
          {target.role === 'admin' ? t('user.roleAdmin') : t('user.roleUser')}
        </Badge>
        {target.banned ? <Badge variant="destructive">{t('users.banned')}</Badge> : null}
        {target.twoFactorEnabled ? <Badge variant="outline">{t('user.twoFactor')}</Badge> : null}
      </div>

      <UserActions
        userId={target.id}
        banned={Boolean(target.banned)}
        role={target.role ?? 'user'}
        isSelf={target.id === adminSession.user.id}
        isAdmin={isPlatformAdmin(target)}
      />

      <section className="space-y-2">
        <h2 className="font-heading font-medium">
          {t('user.sessions', { count: sessions.length })}
        </h2>
        {sessions.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('user.noSessions')}</p>
        ) : (
          <ul className="surface divide-border divide-y rounded-xl text-sm">
            {sessions.map((item) => (
              <li key={item.id} className="p-3">
                {describeUserAgent(item.userAgent)} · {item.ipAddress ?? '—'}
                {item.impersonatedBy ? ` · ${t('user.impersonated')}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Stagger>
  );
}

export default function AdminUserPage(props: AdminUserPageProps) {
  return (
    <Suspense fallback={null}>
      <AdminUserContent {...props} />
    </Suspense>
  );
}
