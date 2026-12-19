import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { RocketIllustration } from '@/components/marketing/rocket-illustration';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

export function CtaSection() {
  const t = useTranslations('marketing.cta');

  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <div className="hero-glow surface neon-panel relative flex flex-col items-center gap-8 overflow-hidden rounded-3xl px-8 py-12 text-center md:flex-row md:px-12 md:text-start">
        <div aria-hidden className="neon-grid absolute inset-0" />
        <div aria-hidden className="neon-stars absolute inset-0" />
        <RocketIllustration className="relative size-32 shrink-0 md:size-44" />
        <div className="relative flex-1">
          <h2 className="text-title font-bold md:text-4xl">{t('title')}</h2>
          <p className="text-muted-foreground mt-2 max-w-xl">{t('body')}</p>
        </div>
        <Link
          href="/sign-up"
          prefetch={false}
          className={cn(buttonVariants({ size: 'lg' }), 'relative')}
        >
          {t('button')}
          <ArrowRight data-icon="inline-end" className="rtl:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
