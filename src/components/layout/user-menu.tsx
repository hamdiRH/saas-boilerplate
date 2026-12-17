'use client';

import { useTranslations } from 'next-intl';

import { useConsent } from '@/components/consent/consent-provider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Link, useRouter } from '@/i18n/navigation';
import { resetAnalytics } from '@/libs/analytics/client';
import { authClient } from '@/libs/auth-client';
import { clearPwaData } from '@/libs/pwa/register';

interface Props {
  isAdmin?: boolean;
  user: { name: string; email: string };
}

function initials(name: string) {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function UserMenu({ isAdmin = false, user }: Props) {
  const t = useTranslations('auth.userMenu');
  const footerT = useTranslations('footer');
  const { openSettings } = useConsent();
  const router = useRouter();

  async function signOut() {
    resetAnalytics();
    // invalidates the session server-side and clears the cookie
    await authClient.signOut();
    // Nothing from this session may stay readable on a shared device.
    await clearPwaData();
    router.replace('/');
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Avatar className="size-9">
          <AvatarFallback variant="brand">{initials(user.name) || '?'}</AvatarFallback>
        </Avatar>
        <span className="sr-only"> {t('menuLabel')}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <p className="text-muted-foreground text-xs">{t('signedInAs')}</p>
            <p className="truncate text-sm font-medium">{user.email}</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {isAdmin ? (
          <DropdownMenuItem render={<Link href="/admin/users" />}>{t('admin')}</DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={openSettings}>{footerT('cookieSettings')}</DropdownMenuItem>
        <DropdownMenuItem onClick={signOut}>{t('signOut')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
