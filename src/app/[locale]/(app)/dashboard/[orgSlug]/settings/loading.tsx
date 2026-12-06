import { useTranslations } from 'next-intl';

import { FormSkeleton } from '@/components/layout/skeletons';

export default function Loading() {
  const t = useTranslations('common');
  return <FormSkeleton label={t('loading')} />;
}
