'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { deleteProject } from '@/actions/projects';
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
import { useRouter } from '@/i18n/navigation';
import { notify } from '@/libs/notify';

export function DeleteProjectButton({ orgSlug, id }: { orgSlug: string; id: string }) {
  const t = useTranslations('org.projects');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await deleteProject({ orgSlug, id });
      if (!result.ok) {
        notify.error(t('deleteFailed'));
        return;
      }
      notify.success(t('deleted'));
      router.push(`/dashboard/${orgSlug}/projects`);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>{t('delete')}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('delete')}</DialogTitle>
          <DialogDescription>{t('deleteConfirm')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t('cancel')}</DialogClose>
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            {t('delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
