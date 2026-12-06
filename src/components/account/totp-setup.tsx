'use client';

import { useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { BackupCodes } from '@/components/account/backup-codes';
import { FormError } from '@/components/forms/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from '@/i18n/navigation';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';
import { secretFromTotpUri } from '@/utils/totp';

type Step = 'start' | 'scan' | 'backup';

export function TotpSetup() {
  const t = useTranslations('security.mfa');
  const router = useRouter();
  const [step, setStep] = useState<Step>('start');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [uri, setUri] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function begin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    // Re-authentication with the password; returns the secret URI + 10 backup codes
    const { data, error: failure } = await authClient.twoFactor.enable({
      method: 'totp',
      password,
    });
    setBusy(false);

    if (failure || !data) {
      setError(authErrorKey(failure));
      return;
    }
    if (data.method !== 'totp') {
      setError(authErrorKey(null));
      return;
    }
    setPassword('');
    setUri(data.totpURI);
    setBackupCodes(data.backupCodes);
    setStep('scan');
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^\d{6}$/u.test(code)) {
      setError('validation.totpCode');
      return;
    }

    setBusy(true);
    // 2FA only becomes ACTIVE after the first valid code — so a typo can't lock you out
    const { error: failure } = await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);

    if (failure) {
      setError(authErrorKey(failure, 'auth.errors.invalidCode'));
      return;
    }
    notify.success(t('enabled'));
    setStep('backup');
  }

  if (step === 'backup') {
    return <BackupCodes codes={backupCodes} onDone={() => router.refresh()} />;
  }

  if (step === 'scan') {
    return (
      <form onSubmit={confirm} noValidate className="space-y-4">
        <FormError messageKey={error} />
        <div>
          <h3 className="font-medium">{t('scanTitle')}</h3>
          <p className="text-muted-foreground text-sm">{t('scanDescription')}</p>
        </div>
        <div className="flex justify-center rounded-md bg-white p-4">
          <QRCodeSVG value={uri} size={176} />
        </div>
        <p className="text-muted-foreground text-xs">
          {t('manualKey')}:{' '}
          <code className="font-mono text-sm select-all">{secretFromTotpUri(uri)}</code>
        </p>
        <div className="space-y-2">
          <Label htmlFor="totp-code">{t('code')}</Label>
          <Input
            id="totp-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replaceAll(/\D/gu, ''))}
          />
        </div>
        <Button type="submit" disabled={busy}>
          {t('verify')}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={begin} className="space-y-4">
      <FormError messageKey={error} />
      <div className="space-y-2">
        <Label htmlFor="mfa-password">{t('password')}</Label>
        <Input
          id="mfa-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={busy || password.length === 0}>
        {t('enable')}
      </Button>
    </form>
  );
}
