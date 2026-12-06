'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/forms/form-error';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';

interface Props {
  invitationId: string;
  orgName: string;
  orgSlug: string;
}

export function AcceptInvitationButtons({ invitationId, orgName, orgSlug }: Props) {
  const t = useTranslations('org.accept');
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function accept() {
    setBusy(true);
    setError(null);
    let result: Awaited<ReturnType<typeof authClient.organization.acceptInvitation>>;
    try {
      result = await authClient.organization.acceptInvitation({ invitationId });
    } catch {
      setError('errors.internal');
      setBusy(false);
      return;
    }

    if (result.error) {
      setError(authErrorKey(result.error));
      setBusy(false);
      return;
    }
    if (!result.data) {
      setError('errors.internal');
      setBusy(false);
      return;
    }

    const organizationId = result.data.member?.organizationId;
    if (organizationId) {
      try {
        const { error: activeError } = await authClient.organization.setActive({
          organizationId,
        });
        if (activeError) {
          notify.error(t('activeFailed'));
        }
      } catch {
        notify.error(t('activeFailed'));
      }
    }
    notify.success(t('joined', { org: orgName }));
    router.push(`/dashboard/${orgSlug}`);
    router.refresh();
  }

  async function decline() {
    setBusy(true);
    setError(null);
    try {
      const { error: declineError } = await authClient.organization.rejectInvitation({
        invitationId,
      });
      if (declineError) {
        setError(authErrorKey(declineError));
        setBusy(false);
        return;
      }
    } catch {
      setError('errors.internal');
      setBusy(false);
      return;
    }
    notify.info(t('declined'));
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <FormError messageKey={error} />
      <Button className="w-full" disabled={busy} onClick={accept}>
        {t('accept')}
      </Button>
      <Button className="w-full" variant="ghost" disabled={busy} onClick={decline}>
        {t('decline')}
      </Button>
    </div>
  );
}
