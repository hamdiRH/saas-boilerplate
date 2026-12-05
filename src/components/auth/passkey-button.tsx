'use client';

import type { Route } from 'next';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { FormError } from '@/components/forms/form-error';
import { Button } from '@/components/ui/button';
import { usePasskeySupport } from '@/hooks/use-passkey-support';
import { trackEvent } from '@/libs/analytics/client';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';

export function PasskeyButton({ callbackUrl }: { callbackUrl: string }) {
  const t = useTranslations('auth.signIn');
  // callbackUrl is a full path (with locale)
  const router = useRouter();
  const supported = usePasskeySupport();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!supported) {
    return null;
  }

  async function signIn() {
    setError(null);
    setBusy(true);
    const { error: failure } = await authClient.signIn.passkey();
    setBusy(false);

    if (failure) {
      // Cancellation displays the friendly message.
      setError(authErrorKey(failure, 'auth.errors.passkeyFailed'));
      return;
    }
    trackEvent('user_signed_in', { method: 'passkey' });
    router.push(callbackUrl as Route);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <FormError messageKey={error} />
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={busy}
        aria-busy={busy}
        onClick={signIn}
      >
        {t('passkey')}
      </Button>
    </div>
  );
}
