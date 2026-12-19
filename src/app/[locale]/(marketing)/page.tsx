import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { CtaSection } from '@/components/marketing/cta-section';
import { DevSection } from '@/components/marketing/dev-section';
import { FAQ_KEYS, FaqSection } from '@/components/marketing/faq-section';
import { FeatureGrid } from '@/components/marketing/feature-grid';
import { HeroSection } from '@/components/marketing/hero-section';
import { StackStrip } from '@/components/marketing/stack-strip';
import { JsonLd } from '@/components/seo/json-ld';
import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { faqPageJsonLd, softwareApplicationJsonLd } from '@/libs/json-ld';
import { siteMetadata } from '@/libs/site-metadata';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [faq, meta] = await Promise.all([
    getTranslations({ locale, namespace: 'marketing.faq' }),
    getTranslations({ locale, namespace: 'meta' }),
  ]);

  return (
    <>
      <JsonLd
        data={softwareApplicationJsonLd({
          name: brand.name,
          description: meta('home.description', { appName: brand.name }),
          url: brand.url,
        })}
      />
      <JsonLd
        data={faqPageJsonLd(
          FAQ_KEYS.map((key) => ({
            question: faq(`items.${key}.q`, { appName: brand.name }),
            answer: faq(`items.${key}.a`),
          })),
        )}
      />
      <HeroSection />
      <div aria-hidden className="neon-divider mx-auto max-w-5xl" />
      <StackStrip />
      <FeatureGrid />
      <DevSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'home', path: '/' });
}
