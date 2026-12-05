import { useTranslations } from 'next-intl';

import { ListSkeleton } from '@/components/layout/skeletons';

export default function Loading() {
  const t = useTranslations('common');
  return <ListSkeleton label={t('loading')} />;
}
