import type { Metadata } from 'next';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';

import { JsonLd } from '@/components/seo/json-ld';
import { brand } from '@/config/brand';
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
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-20">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: nav('home'), url: pageUrl(brand.url, locale, '/') },
          { name: nav('about'), url: pageUrl(brand.url, locale, '/about') },
        ])}
      />
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">
          {t('title', { appName: brand.name })}
        </h1>
        <p className="text-muted-foreground mt-4 text-lg">{t('intro', { appName: brand.name })}</p>
      </header>
      <section>
        <h2 className="text-2xl font-semibold">{t('mission.title')}</h2>
        <p className="text-muted-foreground mt-2">{t('mission.body')}</p>
      </section>
      <section>
        <h2 className="text-2xl font-semibold">{t('principles.title')}</h2>
        <ul className="text-muted-foreground mt-2 list-disc ps-6">
          <li>{t('principles.p1')}</li>
          <li>{t('principles.p2')}</li>
          <li>{t('principles.p3')}</li>
        </ul>
      </section>
    </article>
  );
}
