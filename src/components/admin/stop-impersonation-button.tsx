'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { stopImpersonation } from '@/actions/admin';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { resetAnalytics } from '@/libs/analytics/client';
import { notify } from '@/libs/notify';

export function StopImpersonationButton() {
  const t = useTranslations('admin.banner');
  const tAll = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await stopImpersonation();
          if (!result.ok) {
            const key = result.error.messageKey;
            notify.error(tAll.has(key as never) ? tAll(key as never) : t('stopFailed'));
            return;
          }
          resetAnalytics();
          router.replace('/admin/users');
          router.refresh();
        })
      }
    >
      {t('stop')}
    </Button>
  );
}
