'use client';

import { useTranslations } from 'next-intl';
import type { FormEvent } from 'react';
import { useState } from 'react';

import { deleteOrganization } from '@/actions/organization';
import { ReauthNotice } from '@/components/account/reauth-notice';
import { FormError } from '@/components/forms/form-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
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
import { notify } from '@/libs/notify';

export function DeleteOrganizationForm({ orgSlug, orgName }: { orgSlug: string; orgName: string }) {
  const t = useTranslations('org.settings.danger');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [busy, setBusy] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (busy) {
      return;
    }
    setOpen(nextOpen);
    if (!nextOpen) {
      setConfirm('');
      setError(null);
      setNeedsReauth(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await deleteOrganization({ orgSlug, confirm });
    setBusy(false);

    if (result.ok) {
      notify.success(t('deleted'));
      router.replace('/dashboard');
      router.refresh();
    } else if (result.error.code === 'REAUTH_REQUIRED') {
      setNeedsReauth(true);
    } else {
      setError(result.error.fieldErrors?.confirm?.[0] ?? result.error.messageKey);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="destructive" />}>{t('button')}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('confirmTitle')}</DialogTitle>
          <DialogDescription>{t('confirmDescription', { name: orgName })}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {needsReauth ? <ReauthNotice callbackUrl={`/dashboard/${orgSlug}/settings`} /> : null}
          <FormError messageKey={error} />
          <div className="space-y-2">
            <Label htmlFor="confirm-org-name">{t('confirmLabel')}</Label>
            <Input
              id="confirm-org-name"
              autoComplete="off"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" disabled={busy} />}>
              {t('cancel')}
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={busy || confirm.trim() !== orgName}
            >
              {t('submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
