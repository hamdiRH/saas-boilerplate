'use client';

import {
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { domMax, LazyMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { Route } from 'next';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

export function useAppLinks() {
  const t = useTranslations();
  const { orgSlug } = useParams<{ orgSlug?: string }>();

  const orgLinks = orgSlug
    ? [
        { href: `/dashboard/${orgSlug}`, icon: LayoutDashboard, label: t('org.nav.overview') },
        {
          href: `/dashboard/${orgSlug}/projects`,
          icon: FolderKanban,
          label: t('org.nav.projects'),
        },
        { href: `/dashboard/${orgSlug}/members`, icon: Users, label: t('org.nav.members') },
        { href: `/dashboard/${orgSlug}/settings`, icon: Settings, label: t('org.nav.settings') },
      ]
    : [];

  return {
    account: [{ href: '/dashboard/account/profile', icon: UserRound, label: t('nav.account') }],
    workspace: orgLinks,
  } as const;
}

type AppLink = ReturnType<typeof useAppLinks>['workspace'][number];

function NavItem({ active, icon: Icon, href, label }: AppLink & { active: boolean }) {
  return (
    <Link
      href={href as Route}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
        active
          ? 'text-foreground'
          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
      )}
    >
      {active ? (
        <m.span
          aria-hidden
          layoutId="app-nav-active"
          className="nav-glow absolute inset-0 rounded-xl"
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        />
      ) : null}
      <span
        aria-hidden
        className={cn(
          'relative grid size-8 shrink-0 place-items-center rounded-lg transition-colors',
          active ? 'neon-tile neon-brand' : 'bg-muted/70 group-hover:bg-muted',
        )}
      >
        <Icon className={cn('size-4', active && 'neon-icon')} />
      </span>
      <span className="relative">{label}</span>
    </Link>
  );
}

export function AppNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const { account, workspace } = useAppLinks();
  const pathname = usePathname();
  const t = useTranslations('nav');
  const adminT = useTranslations('auth.userMenu');

  const sections = [
    { key: 'workspace', label: t('workspace'), links: workspace },
    { key: 'account', label: t('account'), links: account },
  ].filter((section) => section.links.length > 0);

  return (
    <LazyMotion features={domMax}>
      <nav className="flex flex-col gap-6">
        {sections.map((section) => (
          <div key={section.key} className="flex flex-col gap-1">
            <p className="text-muted-foreground px-2.5 pb-1 text-xs font-semibold tracking-wider uppercase">
              {section.label}
            </p>
            {section.links.map((link) => (
              <NavItem key={link.href} {...link} active={pathname === link.href} />
            ))}
          </div>
        ))}
        {isAdmin ? (
          <NavItem
            href="/admin"
            icon={ShieldCheck}
            label={adminT('admin')}
            active={pathname.startsWith('/admin')}
          />
        ) : null}
      </nav>
    </LazyMotion>
  );
}
