'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ProjectForm } from '@/components/org/project-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export function CreateProjectDialog({
  orgSlug,
  triggerLabel,
}: {
  orgSlug: string;
  triggerLabel?: string;
}) {
  const t = useTranslations('org.projects');
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button>{triggerLabel ?? t('new')}</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('new')}</DialogTitle>
        </DialogHeader>
        <ProjectForm orgSlug={orgSlug} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
