import { FlaskConical, Puzzle, ShieldCheck, Target } from 'lucide-react';
import type { Metadata } from 'next';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';

import { CtaSection } from '@/components/marketing/cta-section';
import { PageHero } from '@/components/marketing/page-hero';
import { JsonLd } from '@/components/seo/json-ld';
import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { breadcrumbJsonLd } from '@/libs/json-ld';
import { pageUrl } from '@/libs/seo';
import { siteMetadata } from '@/libs/site-metadata';
import { cn } from '@/utils/cn';

const PRINCIPLES = [
  { icon: ShieldCheck, key: 'p1', tone: 'neon-info' },
  { icon: Puzzle, key: 'p2', tone: 'neon-brand' },
  { icon: FlaskConical, key: 'p3', tone: 'neon-success' },
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'about', path: '/about' });
}

export default function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = useTranslations('about');
  const nav = useTranslations('nav');

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: nav('home'), url: pageUrl(brand.url, locale, '/') },
          { name: nav('about'), url: pageUrl(brand.url, locale, '/about') },
        ])}
      />
      <PageHero
        badge={t('badge')}
        title={t('title', { appName: brand.name })}
        description={t('intro', { appName: brand.name })}
      />
      <article className="mx-auto max-w-5xl space-y-14 px-4 pb-8">
        <section className="glass-panel flex flex-col gap-5 rounded-3xl p-8 sm:flex-row sm:items-center">
          <span
            aria-hidden
            className="neon-tile neon-brand grid size-16 shrink-0 place-items-center rounded-2xl"
          >
            <Target className="neon-icon size-8" />
          </span>
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t('mission.title')}</h2>
            <p className="text-muted-foreground mt-2 text-lg text-pretty">{t('mission.body')}</p>
          </div>
        </section>
        <section>
          <h2 className="font-heading text-center text-2xl font-semibold">
            {t('principles.title')}
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {PRINCIPLES.map(({ icon: Icon, key, tone }) => (
              <li key={key} className={cn('surface neon-card rounded-2xl p-6', tone)}>
                <span aria-hidden className="neon-tile grid size-12 place-items-center rounded-xl">
                  <Icon className="neon-icon size-6" />
                </span>
                <p className="mt-4 font-medium text-pretty">{t(`principles.${key}`)}</p>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <CtaSection />
    </>
  );
}
