import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { JsonLd } from '@/components/seo/json-ld';
import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { organizationJsonLd, webSiteJsonLd } from '@/libs/json-ld';

export default async function MarketingLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const sameAs = Object.values(brand.social).filter((value): value is string => Boolean(value));

  return (
    <>
      <JsonLd
        data={organizationJsonLd({
          name: brand.name,
          url: brand.url,
          logo: new URL('/icon', brand.url).toString(),
          sameAs,
        })}
      />
      <JsonLd data={webSiteJsonLd({ name: brand.name, url: brand.url })} />
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
