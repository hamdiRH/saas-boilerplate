import { Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export function HeroSection() {
  const t = useTranslations('marketing.hero');

  return (
    <section className="hero-glow">
      <div className="mx-auto max-w-4xl px-4 py-24 text-center md:py-32">
        <Badge className="mb-6">
          <Sparkles data-icon="inline-start" />
          {t('badge')}
        </Badge>
        <h1 className="text-display text-gradient-brand font-bold text-balance">{t('title')}</h1>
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
      </div>
    </section>
  );
}
