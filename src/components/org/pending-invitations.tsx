'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';

interface InvitationItem {
  id: string;
  email: string;
  role: string | null;
  expiresAt: string;
  expired: boolean;
}

interface Props {
  invitations: InvitationItem[];
  organizationId: string;
  canManage: boolean;
}

interface ActionError {
  code?: string;
  status?: number;
}

type InvitationAction = () => Promise<{ error: ActionError | null }>;

export function PendingInvitations({ invitations, organizationId, canManage }: Props) {
  const t = useTranslations('org.invitations');
  const tRoles = useTranslations('org.roles');
  const tAll = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(task: InvitationAction, success: string) {
    startTransition(async () => {
      try {
        const { error } = await task();
        if (error) {
          const key = authErrorKey(error);
          toast.error(tAll.has(key as never) ? tAll(key as never) : tAll('errors.internal'));
          return;
        }
        toast.success(success);
        router.refresh();
      } catch {
        toast.error(tAll('errors.internal'));
      }
    });
  }

  if (invitations.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('none')}</p>;
  }

  return (
    <ul className="divide-y rounded-md border">
      {invitations.map((item) => {
        const role =
          item.role === 'owner' || item.role === 'admin' || item.role === 'member'
            ? item.role
            : 'member';
        return (
          <li key={item.id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-sm font-medium">
                {item.email}
                <Badge variant="secondary">{tRoles(role)}</Badge>
              </p>
              <p className="text-muted-foreground text-xs">
                {item.expired
                  ? t('expired')
                  : t('expires', {
                      date: format.dateTime(new Date(item.expiresAt), { dateStyle: 'medium' }),
                    })}
              </p>
            </div>
            {canManage ? (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () =>
                        authClient.organization.inviteMember({
                          email: item.email,
                          role: role === 'owner' ? 'admin' : role,
                          organizationId,
                          resend: true,
                        }),
                      t('resent'),
                    )
                  }
                >
                  {t('resend')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => authClient.organization.cancelInvitation({ invitationId: item.id }),
                      t('revoked'),
                    )
                  }
                >
                  {t('revoke')}
                </Button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
