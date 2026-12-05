'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useConsent } from '@/components/consent/consent-provider';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

function SettingsDialog() {
  const t = useTranslations('consent');
  const { choice, gpc, settingsOpen, closeSettings, save } = useConsent();
  const [draft, setDraft] = useState(choice);

  return (
    <Dialog open={settingsOpen} onOpenChange={(open) => (open ? undefined : closeSettings())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('settingsTitle')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="consent-necessary"
              checked
              disabled
              aria-describedby="consent-necessary-d"
            />
            <div>
              <Label htmlFor="consent-necessary">{t('necessary')}</Label>
              <p id="consent-necessary-d" className="text-muted-foreground text-sm">
                {t('necessaryDescription')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Checkbox
              id="consent-analytics"
              checked={draft.analytics && !gpc}
              disabled={gpc}
              onCheckedChange={(value) => setDraft({ ...draft, analytics: value === true })}
            />
            <div>
              <Label htmlFor="consent-analytics">{t('analytics')}</Label>
              <p className="text-muted-foreground text-sm">
                {gpc ? t('gpc') : t('analyticsDescription')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Checkbox
              id="consent-replay"
              checked={draft.replay}
              onCheckedChange={(value) => setDraft({ ...draft, replay: value === true })}
            />
            <div>
              <Label htmlFor="consent-replay">{t('replay')}</Label>
              <p className="text-muted-foreground text-sm">{t('replayDescription')}</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => save(draft)}>{t('save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ConsentBanner() {
  const t = useTranslations('consent');
  const { status, choice, gpc, settingsOpen, acceptAll, rejectAll, openSettings } = useConsent();

  return (
    <>
      {status === 'unset' ? (
        <section
          aria-label={t('title')}
          className="bg-background fixed inset-x-0 bottom-0 z-40 border-t p-4 shadow-lg"
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-3 md:flex-row md:items-center">
            <div className="flex-1">
              <h2 className="font-medium">{t('title')}</h2>
              <p className="text-muted-foreground text-sm">{t('description')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={rejectAll}>
                {t('rejectAll')}
              </Button>
              <Button variant="outline" onClick={openSettings}>
                {t('customize')}
              </Button>
              <Button onClick={acceptAll}>{t('acceptAll')}</Button>
            </div>
          </div>
        </section>
      ) : null}
      <SettingsDialog key={`${settingsOpen}-${choice.analytics}-${choice.replay}-${gpc}`} />
    </>
  );
}
