'use client';

import { useTranslations } from 'next-intl';

export function SkipLink() {
  const t = useTranslations('common');

  return (
    <a
      href="#main"
      className="bg-background sr-only rounded-md px-4 py-2 shadow focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50"
    >
      {t('skipToContent')}
    </a>
  );
}
