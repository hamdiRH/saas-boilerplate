'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { useConsent } from '@/components/consent/consent-provider';
import { Button } from '@/components/ui/button';

const ConsentSettingsDialog = dynamic(() =>
  import('./consent-settings-dialog').then((module) => module.ConsentSettingsDialog),
);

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
      {settingsOpen ? (
        <ConsentSettingsDialog
          key={`${settingsOpen}-${choice.analytics}-${choice.replay}-${gpc}`}
        />
      ) : null}
    </>
  );
}
