import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SecuritySection } from '@/components/account/security-section';
import { computeSecurityScore } from '@/libs/security-score';

interface Props {
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  passkeyCount: number;
}

export function SecurityScore(props: Props) {
  const t = useTranslations('security.score');
  const { items, count, total } = computeSecurityScore(props);

  return (
    <SecuritySection title={t('title')} description={t('summary', { count, total })}>
      <progress
        aria-label={t('title')}
        className="accent-primary mb-4 h-2 w-full"
        value={count}
        max={total}
      />
      <ul className="space-y-2 text-sm">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-2">
            {item.done ? (
              <Check className="text-primary size-4" aria-hidden />
            ) : (
              <X className="text-muted-foreground size-4" aria-hidden />
            )}
            <span className={item.done ? '' : 'text-muted-foreground'}>{t(item.key)}</span>
            <span className="sr-only">{item.done ? '✓' : '✗'}</span>
          </li>
        ))}
      </ul>
    </SecuritySection>
  );
}
