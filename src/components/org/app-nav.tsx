'use client';

import { FolderKanban, LayoutDashboard, Settings, UserRound, Users } from 'lucide-react';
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

  return [
    ...orgLinks,
    { href: '/dashboard/account/profile', icon: UserRound, label: t('nav.account') },
  ] as const;
}

export function AppNav() {
  const links = useAppLinks();
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 text-sm">
      {links.map(({ icon: Icon, ...link }) => (
        <Link
          key={link.href}
          href={link.href as Route}
          aria-current={pathname === link.href ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium ring-1 ring-transparent transition-colors',
            pathname === link.href
              ? 'bg-sidebar-accent text-sidebar-accent-foreground ring-primary/40'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
          )}
        >
          <Icon className="size-[1.125rem] shrink-0" aria-hidden />
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
