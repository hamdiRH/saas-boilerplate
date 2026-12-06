'use client';

import { useTranslations } from 'next-intl';

import { Alert, AlertDescription } from '@/components/ui/alert';

/** Form-level error. `messageKey` is a full key such as "errors.internal". */
export function FormError({
  messageKey,
  reference,
}: {
  messageKey?: string | null;
  reference?: string | null;
}) {
  const t = useTranslations();
  if (!messageKey && !reference) {
    return null;
  }

  let translatedMessage: string | null = null;
  if (messageKey) {
    translatedMessage = t.has(messageKey as never) ? t(messageKey as never) : t('errors.internal');
  }

  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>
        {translatedMessage}
        {reference ? (
          <span className="mt-1 block text-xs opacity-80">
            {t('errors.reference')}: {reference}
          </span>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
