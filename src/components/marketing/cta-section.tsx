import { useTranslations } from 'next-intl';

import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export function CtaSection() {
  const t = useTranslations('marketing.cta');

  return (
    <section className="mx-auto max-w-5xl px-4 py-20">
      <div className="hero-glow surface rounded-2xl px-6 py-14 text-center">
        <h2 className="text-title font-bold md:text-4xl">{t('title')}</h2>
        <p className="text-muted-foreground mt-3">{t('body')}</p>
        <Link href="/sign-up" prefetch={false} className={`${buttonVariants({ size: 'lg' })} mt-8`}>
          {t('button')}
        </Link>
      </div>
    </section>
  );
}
