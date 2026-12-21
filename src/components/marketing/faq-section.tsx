import { useTranslations } from 'next-intl';

import { Reveal } from '@/components/motion/motion';
import { brand } from '@/config/brand';

export const FAQ_KEYS = ['q1', 'q2', 'q3', 'q4', 'q5'] as const;

export function FaqSection() {
  const t = useTranslations('marketing.faq');

  return (
    <Reveal className="mx-auto max-w-3xl px-4 py-16" as="section">
      <h2 className="text-center text-3xl font-semibold tracking-tight">{t('title')}</h2>
      <div className="surface neon-card neon-brand divide-border mt-10 divide-y overflow-hidden rounded-2xl">
        {FAQ_KEYS.map((key) => (
          <details key={key} className="group hover:bg-accent/40 p-5 transition-colors">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {t(`items.${key}.q`, { appName: brand.name })}
              <span
                aria-hidden
                className="text-muted-foreground transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="text-muted-foreground mt-3 text-sm">{t(`items.${key}.a`)}</p>
          </details>
        ))}
      </div>
    </Reveal>
  );
}
