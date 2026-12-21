'use client';

import { LayoutDashboard, Users } from 'lucide-react';
import { domMax, LazyMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { Route } from 'next';
import { useTranslations } from 'next-intl';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

export function AdminNav() {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();
  const links = [
    { href: '/admin', icon: LayoutDashboard, label: t('overview'), active: pathname === '/admin' },
    {
      href: '/admin/users',
      icon: Users,
      label: t('users'),
      active: pathname.startsWith('/admin/users'),
    },
  ];

  return (
    <LazyMotion features={domMax}>
      <nav aria-label={t('label')} className="flex gap-1 text-sm">
        {links.map(({ icon: Icon, ...link }) => (
          <Link
            key={link.href}
            href={link.href as Route}
            aria-current={link.active ? 'page' : undefined}
            className={cn(
              'text-muted-foreground hover:text-foreground focus-visible:ring-ring relative flex h-9 items-center gap-2 rounded-lg px-3 font-medium transition-colors outline-none focus-visible:ring-2',
              link.active && 'text-foreground',
            )}
          >
            {link.active ? (
              <m.span
                aria-hidden
                layoutId="admin-nav-active"
                className="nav-glow absolute inset-0 rounded-lg"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            ) : null}
            <Icon className="relative size-4" aria-hidden />
            <span className="relative max-sm:sr-only">{link.label}</span>
          </Link>
        ))}
      </nav>
    </LazyMotion>
  );
}
