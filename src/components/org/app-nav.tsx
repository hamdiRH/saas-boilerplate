'use client';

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
        { href: `/dashboard/${orgSlug}`, label: t('org.nav.overview') },
        { href: `/dashboard/${orgSlug}/projects`, label: t('org.nav.projects') },
        { href: `/dashboard/${orgSlug}/members`, label: t('org.nav.members') },
        { href: `/dashboard/${orgSlug}/settings`, label: t('org.nav.settings') },
      ]
    : [];

  return [...orgLinks, { href: '/dashboard/account/profile', label: t('nav.account') }] as const;
}

export function AppNav() {
  const links = useAppLinks();
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 text-sm">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href as Route}
          aria-current={pathname === link.href ? 'page' : undefined}
          className={cn(
            'rounded px-2 py-1.5',
            pathname === link.href
              ? 'bg-muted font-medium'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
