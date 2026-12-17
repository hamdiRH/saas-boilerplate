import { useTranslations } from 'next-intl';

import { brand } from '@/config/brand';

export const FAQ_KEYS = ['q1', 'q2', 'q3', 'q4', 'q5'] as const;

export function FaqSection() {
  const t = useTranslations('marketing.faq');

  return (
    <section className="mx-auto max-w-3xl px-4 py-20">
      <h2 className="text-center text-3xl font-semibold tracking-tight">{t('title')}</h2>
      <div className="surface divide-border mt-10 divide-y rounded-xl">
        {FAQ_KEYS.map((key) => (
          <details key={key} className="group p-4">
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
    </section>
  );
}
