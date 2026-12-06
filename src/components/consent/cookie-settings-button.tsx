'use client';

import { useTranslations } from 'next-intl';

import { useConsent } from '@/components/consent/consent-provider';

export function CookieSettingsButton({ className, label }: { className?: string; label?: string }) {
  const t = useTranslations('footer');
  const { openSettings } = useConsent();
  return (
    <button type="button" className={className ?? 'underline'} onClick={openSettings}>
      {label ?? t('cookieSettings')}
    </button>
  );
}
