import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { LogoMark } from '@/components/layout/logo';
import { Reveal } from '@/components/motion/motion';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

export function CtaSection() {
  const t = useTranslations('marketing.cta');

  return (
    <Reveal className="mx-auto max-w-6xl px-4 py-20" as="section">
      <div className="from-primary via-primary to-brand/70 shadow-glow relative flex flex-col items-center gap-8 overflow-hidden rounded-3xl bg-linear-to-r px-8 py-12 text-center md:flex-row md:px-12 md:text-start">
        <div aria-hidden className="neon-stars absolute inset-0 opacity-60" />
        <div aria-hidden className="relative shrink-0">
          <LogoMark className="size-24 md:size-28" />
          <Sparkles className="text-primary-foreground absolute -end-3 -top-2 size-5" />
        </div>
        <div className="text-primary-foreground relative flex-1">
          <h2 className="text-title font-bold text-balance md:text-4xl">{t('title')}</h2>
          <p className="mt-2 max-w-xl opacity-85">{t('body')}</p>
        </div>
        <Link
          href="/sign-up"
          prefetch={false}
          className={cn(
            buttonVariants({ size: 'lg' }),
            'bg-primary-foreground text-primary hover:bg-primary-foreground/90 relative',
          )}
        >
          {t('button')}
          <ArrowRight data-icon="inline-end" className="rtl:rotate-180" />
        </Link>
      </div>
    </Reveal>
  );
}
