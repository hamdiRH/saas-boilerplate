'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { transferOwnership } from '@/actions/organization';
import { ReauthNotice } from '@/components/account/reauth-notice';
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

interface Candidate {
  memberId: string;
  label: string;
}

export function TransferOwnershipDialog({
  orgSlug,
  candidates,
}: {
  orgSlug: string;
  candidates: Candidate[];
}) {
  const t = useTranslations('org.members');
  const router = useRouter();
  const selectId = useId();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [busy, setBusy] = useState(false);

  if (candidates.length === 0) {
    return null;
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setTarget('');
      setError(null);
      setNeedsReauth(false);
    }
  }

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    const result = await transferOwnership({ orgSlug, memberId: target });
    setBusy(false);

    if (result.ok) {
      notify.success(t('transferred'));
      handleOpenChange(false);
      router.refresh();
    } else if (result.error.code === 'REAUTH_REQUIRED') {
      setNeedsReauth(true);
    } else {
      setError(result.error.messageKey);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>{t('transfer')}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('transferTitle')}</DialogTitle>
          <DialogDescription>{t('transferDescription')}</DialogDescription>
        </DialogHeader>
        {needsReauth ? <ReauthNotice callbackUrl={`/dashboard/${orgSlug}/members`} /> : null}
        <FormError messageKey={error} />
        <div className="space-y-2">
          <Label htmlFor={selectId}>{t('transferSelect')}</Label>
          <Select value={target} disabled={busy} onValueChange={(value) => setTarget(value ?? '')}>
            <SelectTrigger id={selectId} aria-label={t('transferSelect')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((candidate) => (
                <SelectItem key={candidate.memberId} value={candidate.memberId}>
                  {candidate.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button disabled={busy || !target} onClick={handleSubmit}>
            {t('transfer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
