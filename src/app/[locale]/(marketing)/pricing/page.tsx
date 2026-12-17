import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';

import { JsonLd } from '@/components/seo/json-ld';
import { buttonVariants } from '@/components/ui/button';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { breadcrumbJsonLd } from '@/libs/json-ld';
import { pageUrl } from '@/libs/seo';
import { siteMetadata } from '@/libs/site-metadata';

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
    <section className="hero-glow">
      <div className="mx-auto max-w-6xl px-4 py-20">
        <JsonLd
          data={breadcrumbJsonLd([
            { name: nav('home'), url: pageUrl(brand.url, locale, '/') },
            { name: nav('pricing'), url: pageUrl(brand.url, locale, '/pricing') },
          ])}
        />
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="text-display text-gradient-brand font-bold">{t('title')}</h1>
          <p className="text-muted-foreground mt-3">{t('subtitle')}</p>
        </header>

        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {TIERS.map(({ key, href, featured }) => (
            <li
              key={key}
              className={`surface flex flex-col rounded-xl p-6 ${featured ? 'ring-primary/60 shadow-glow ring-2' : ''}`}
            >
              <h2 className="font-heading text-lg font-semibold">{t(`tiers.${key}.name`)}</h2>
              <p className="font-heading mt-4 text-4xl font-bold">
                {t(`tiers.${key}.price`)}
                <span className="text-muted-foreground ms-1 text-sm font-normal">
                  {t(`tiers.${key}.period`)}
                </span>
              </p>
              <p className="text-muted-foreground mt-2 text-sm">{t(`tiers.${key}.description`)}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm">
                {(['f1', 'f2', 'f3'] as const).map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="text-success size-4 shrink-0" aria-hidden />
                    {t(`tiers.${key}.${feature}`)}
                  </li>
                ))}
              </ul>
              <Link
                href={href}
                prefetch={href !== '/contact'}
                className={`${buttonVariants({ variant: featured ? 'default' : 'outline' })} mt-8`}
              >
                {t(`tiers.${key}.cta`)}
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground mt-8 text-center text-sm">{t('note')}</p>
      </div>
    </section>
  );
}
