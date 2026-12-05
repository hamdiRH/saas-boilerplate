'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { startImpersonation } from '@/actions/admin';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { notify } from '@/libs/notify';

export function ImpersonateButton({ userId }: { userId: string }) {
  const t = useTranslations('admin.user');
  const tAll = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await startImpersonation({ userId });
          if (!result.ok) {
            const key = result.error.messageKey;
            notify.error(tAll.has(key as never) ? tAll(key as never) : tAll('errors.internal'));
            return;
          }
          router.push('/dashboard');
          router.refresh();
        })
      }
    >
      {t('impersonate')}
    </Button>
  );
}
