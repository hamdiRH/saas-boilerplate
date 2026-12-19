import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { HeroIllustration } from '@/components/marketing/hero-illustration';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export function HeroSection() {
  const t = useTranslations('marketing.hero');
  const points = ['tenant', 'security', 'languages'] as const;

  return (
    <section className="hero-glow relative overflow-hidden">
      <div aria-hidden className="neon-grid absolute inset-0" />
      <div aria-hidden className="neon-stars absolute inset-0" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-4 py-20 md:py-32 lg:grid-cols-2">
        <div>
          <Badge className="mb-6">
            <Sparkles data-icon="inline-start" />
            {t('badge')}
          </Badge>
          <h1 className="text-display font-bold text-balance">
            {t('titleLead')}{' '}
            <span className="text-gradient-accent neon-text">{t('titleAccent')}</span>
          </h1>
          <p className="text-muted-foreground mt-6 max-w-lg text-lg text-pretty">{t('subtitle')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/sign-up" prefetch={false} className={buttonVariants({ size: 'lg' })}>
              {t('primary')}
              <ArrowRight data-icon="inline-end" className="rtl:rotate-180" />
            </Link>
            <Link href="/pricing" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
              {t('secondary')}
            </Link>
          </div>
          <ul className="text-muted-foreground mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {points.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <Check aria-hidden className="text-success size-4" />
                {t(`points.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <HeroIllustration className="mb-10 lg:mb-0" />
      </div>
    </section>
  );
}
