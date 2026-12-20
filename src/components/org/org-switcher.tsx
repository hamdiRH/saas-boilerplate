'use client';

import { Building2, ChevronsUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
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
import { authClient } from '@/libs/auth-client';
import { notify } from '@/libs/notify';

interface Props {
  fullWidth?: boolean;
  organizations: { id: string; name: string; slug: string }[];
}

export function OrgSwitcher({ fullWidth = false, organizations }: Props) {
  const t = useTranslations('org.switcher');
  const router = useRouter();
  const { orgSlug } = useParams<{ orgSlug?: string }>();
  const current = organizations.find((org) => org.slug === orgSlug);

  async function selectOrganization(org: Props['organizations'][number]) {
    try {
      const { error } = await authClient.organization.setActive({ organizationId: org.id });
      if (error) {
        notify.error(t('activeFailed'));
      }
    } catch {
      notify.error(t('activeFailed'));
    }
    router.push(`/dashboard/${org.slug}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={fullWidth ? 'w-full justify-between' : 'max-w-56 justify-between'}
          >
            <Building2 className="text-brand size-4 shrink-0" aria-hidden />
            <span className="truncate">{current?.name ?? t('label')}</span>
            {current ? <span className="sr-only"> {t('label')}</span> : null}
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" aria-hidden />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('label')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => {
              void selectOrganization(org);
            }}
            aria-current={org.slug === orgSlug ? 'true' : undefined}
          >
            {org.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/dashboard/new-organization">{t('create')}</Link>} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
