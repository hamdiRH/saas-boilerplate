'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { BackupCodes } from '@/components/account/backup-codes';
import { FormError } from '@/components/forms/form-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from '@/i18n/navigation';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';

function PasswordPrompt({
  id,
  value,
  onChange,
  label,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete="current-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function MfaManage() {
  const t = useTranslations('security.mfa');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);
  const [regenPassword, setRegenPassword] = useState('');
  const [regenOpen, setRegenOpen] = useState(false);

  async function disable(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const { error: failure } = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (failure) {
      return setError(authErrorKey(failure));
    }

    notify.success(t('disabled'));
    setOpen(false);
    router.refresh();
  }

  async function regenerate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const { data, error: failure } = await authClient.twoFactor.generateBackupCodes({
      password: regenPassword,
    });
    setBusy(false);
    if (failure || !data) {
      return setError(authErrorKey(failure));
    }

    notify.success(t('regenerated'));
    setRegenPassword('');
    setRegenOpen(false);
    setNewCodes(data.backupCodes);
  }

  if (newCodes) {
    return <BackupCodes codes={newCodes} onDone={() => setNewCodes(null)} />;
  }

  return (
    <div className="space-y-4">
      <p className="text-primary text-sm font-medium">{t('on')}</p>

      <div className="flex flex-wrap gap-2">
        <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
          <DialogTrigger render={<Button variant="outline" />}>{t('regenerate')}</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('regenerate')}</DialogTitle>
              <DialogDescription>{t('password')}</DialogDescription>
            </DialogHeader>
            <form onSubmit={regenerate} className="space-y-4">
              <FormError messageKey={error} />
              <PasswordPrompt
                id="regen-password"
                value={regenPassword}
                onChange={setRegenPassword}
                label={t('password')}
              />
              <DialogFooter>
                <Button type="submit" disabled={busy || regenPassword.length === 0}>
                  {t('regenerate')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="destructive" />}>{t('disable')}</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('disableTitle')}</DialogTitle>
              <DialogDescription>{t('disableDescription')}</DialogDescription>
            </DialogHeader>
            <form onSubmit={disable} className="space-y-4">
              <FormError messageKey={error} />
              <PasswordPrompt
                id="disable-password"
                value={password}
                onChange={setPassword}
                label={t('password')}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={busy || password.length === 0}
                >
                  {t('disable')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
