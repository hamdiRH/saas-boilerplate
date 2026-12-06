import { useTranslations } from 'next-intl';

import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export function HeroSection() {
  const t = useTranslations('marketing.hero');

  return (
    <section className="mx-auto max-w-3xl px-4 py-20 text-center md:py-28">
      <p className="bg-muted text-muted-foreground mx-auto mb-6 inline-block rounded-full px-3 py-1 text-xs font-medium">
        {t('badge')}
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">
        {t('title')}
      </h1>
      <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg text-pretty">
        {t('subtitle')}
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/sign-up" prefetch={false} className={buttonVariants({ size: 'lg' })}>
          {t('primary')}
        </Link>
        <Link href="/pricing" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
          {t('secondary')}
        </Link>
      </div>
    </section>
  );
}
