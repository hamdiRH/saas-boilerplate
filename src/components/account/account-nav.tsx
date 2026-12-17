'use client';

import { Bell, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

const ITEMS = [
  { href: '/dashboard/account/profile', icon: UserRound, key: 'profile' },
  { href: '/dashboard/account/security', icon: ShieldCheck, key: 'security' },
  { href: '/dashboard/account/notifications', icon: Bell, key: 'notifications' },
  { href: '/dashboard/account/pwa', icon: Smartphone, key: 'pwa' },
] as const;

export function AccountNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-b">
      {ITEMS.map(({ icon: Icon, ...item }) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname === item.href ? 'page' : undefined}
          className={cn(
            '-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition-colors',
            pathname === item.href
              ? 'border-primary text-foreground font-medium'
              : 'text-muted-foreground hover:text-foreground border-transparent',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {t(item.key)}
        </Link>
      ))}
    </nav>
  );
}
