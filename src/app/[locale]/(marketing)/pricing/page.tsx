import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';

import { CtaSection } from '@/components/marketing/cta-section';
import { PageHero } from '@/components/marketing/page-hero';
import { Stagger } from '@/components/motion/motion';
import { JsonLd } from '@/components/seo/json-ld';
import { buttonVariants } from '@/components/ui/button';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { breadcrumbJsonLd } from '@/libs/json-ld';
import { pageUrl } from '@/libs/seo';
import { siteMetadata } from '@/libs/site-metadata';
import { cn } from '@/utils/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'pricing', path: '/pricing' });
}

const TIERS = [
  { key: 'starter', href: '/sign-up', featured: false },
  { key: 'team', href: '/sign-up', featured: true },
  { key: 'enterprise', href: '/contact', featured: false },
] as const;

export default function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = useTranslations('pricing');
  const nav = useTranslations('nav');

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: nav('home'), url: pageUrl(brand.url, locale, '/') },
          { name: nav('pricing'), url: pageUrl(brand.url, locale, '/pricing') },
        ])}
      />
      <PageHero badge={t('badge')} title={t('title')} description={t('subtitle')} />
      <section className="mx-auto max-w-6xl px-4 pb-8">
        <Stagger className="grid gap-6 md:grid-cols-3" as="ul" itemAs="li" itemClassName="flex">
          {TIERS.map(({ key, href, featured }) => (
            <div
              key={key}
              className={cn(
                'surface neon-card relative flex flex-1 flex-col rounded-2xl p-7',
                featured ? 'neon-panel neon-brand' : 'neon-info',
              )}
            >
              {featured ? (
                <span className="bg-primary text-primary-foreground absolute start-1/2 -top-3 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold rtl:translate-x-1/2">
                  {t('popular')}
                </span>
              ) : null}
              <h2 className="font-heading text-lg font-semibold">{t(`tiers.${key}.name`)}</h2>
              <p className="text-muted-foreground mt-2 text-sm">{t(`tiers.${key}.description`)}</p>
              <p className="font-heading mt-6 text-4xl font-bold">
                {t(`tiers.${key}.price`)}
                <span className="text-muted-foreground ms-1 text-sm font-normal">
                  {t(`tiers.${key}.period`)}
                </span>
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {(['f1', 'f2', 'f3'] as const).map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <Check className="text-success size-4 shrink-0" aria-hidden />
                    {t(`tiers.${key}.${feature}`)}
                  </li>
                ))}
              </ul>
              <Link
                href={href}
                prefetch={href !== '/contact'}
                className={cn(
                  buttonVariants({ size: 'lg', variant: featured ? 'default' : 'outline' }),
                  'mt-8',
                )}
              >
                {t(`tiers.${key}.cta`)}
              </Link>
            </div>
          ))}
        </Stagger>
        <p className="text-muted-foreground mt-8 text-center text-sm">{t('note')}</p>
      </section>
      <CtaSection />
    </>
  );
}
