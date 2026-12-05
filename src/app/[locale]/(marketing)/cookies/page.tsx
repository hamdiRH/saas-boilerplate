import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';

import { LegalPage } from '@/components/marketing/legal-page';
import { routing } from '@/i18n/routing';
import { siteMetadata } from '@/libs/site-metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'cookies', path: '/cookies', legal: true });
}

export default function CookiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  return <LegalPage doc="cookies" />;
}
