'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { banUser, revokeUserSessions, setUserRole, unbanUser } from '@/actions/admin';
import { ImpersonateButton } from '@/components/admin/impersonate-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import { notify } from '@/libs/notify';
import type { ActionResult } from '@/utils/action';

interface Props {
  userId: string;
  banned: boolean;
  role: string;
  isSelf: boolean;
  isAdmin: boolean;
}

type UserAction = () => Promise<ActionResult<unknown>>;

export function UserActions({ userId, banned, role, isSelf, isAdmin }: Props) {
  const t = useTranslations('admin.user');
  const tAll = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState('');
  const [nextRole, setNextRole] = useState(role);

  function run(task: UserAction, success: string) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        const key = result.error.messageKey;
        notify.error(tAll.has(key as never) ? tAll(key as never) : tAll('errors.internal'));
        return;
      }
      notify.success(success);
      router.refresh();
    });
  }

  const protectedTarget = isSelf || isAdmin;

  return (
    <div className="space-y-6">
      {protectedTarget ? (
        <p className="text-muted-foreground text-sm">{t('protectedTarget')}</p>
      ) : null}

      {protectedTarget ? null : (
        <div className="space-y-3">
          {banned ? (
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => run(() => unbanUser({ userId }), t('unbanned'))}
            >
              {t('unban')}
            </Button>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="ban-reason">{t('banReason')}</Label>
              <Input
                id="ban-reason"
                value={reason}
                maxLength={200}
                onChange={(event) => setReason(event.target.value)}
              />
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => run(() => banUser({ userId, reason }), t('banned'))}
              >
                {t('ban')}
              </Button>
            </div>
          )}
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => run(() => revokeUserSessions({ userId }), t('revoked'))}
          >
            {t('revoke')}
          </Button>
          <ImpersonateButton userId={userId} />
        </div>
      )}

      {isSelf ? null : (
        <div className="flex items-end gap-2">
          <div className="space-y-2">
            <Label>{t('platformRole')}</Label>
            <Select
              value={nextRole}
              onValueChange={(value) => {
                if (value) {
                  setNextRole(value);
                }
              }}
            >
              <SelectTrigger className="w-40" aria-label={t('platformRole')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">{t('roleUser')}</SelectItem>
                <SelectItem value="admin">{t('roleAdmin')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline"
            disabled={pending || nextRole === role}
            onClick={() => run(() => setUserRole({ userId, role: nextRole }), t('roleSaved'))}
          >
            {t('saveRole')}
          </Button>
        </div>
      )}
    </div>
  );
}
