import type { Metadata } from 'next';

import { routing } from '@/i18n/routing';
import { localizedPath } from '@/libs/route-guard';

type Locale = (typeof routing.locales)[number];

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', fr: 'fr_FR' };

export function pageUrl(baseUrl: string, locale: Locale, path: string): string {
  return new URL(localizedPath(locale, path), baseUrl).toString();
}

export function buildAlternates(baseUrl: string, locale: Locale, path: string) {
  return {
    canonical: pageUrl(baseUrl, locale, path),
    languages: {
      ...Object.fromEntries(routing.locales.map((code) => [code, pageUrl(baseUrl, code, path)])),
      'x-default': pageUrl(baseUrl, routing.defaultLocale, path),
    },
  };
}

interface MetadataInput {
  baseUrl: string;
  siteName: string;
  locale: Locale;
  path: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
  indexable: boolean;
}

export function buildMetadata({
  baseUrl,
  siteName,
  locale,
  path,
  title,
  description,
  absoluteTitle,
  indexable,
}: MetadataInput): Metadata {
  const url = pageUrl(baseUrl, locale, path);
  const openGraphImage = pageUrl(baseUrl, locale, '/opengraph-image');
  const twitterImage = pageUrl(baseUrl, locale, '/twitter-image');

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: buildAlternates(baseUrl, locale, path),
    openGraph: {
      type: 'website',
      url,
      siteName,
      title,
      description,
      locale: OG_LOCALE[locale],
      images: [openGraphImage],
      alternateLocale: routing.locales
        .filter((code) => code !== locale)
        .map((code) => OG_LOCALE[code]),
    },
    twitter: { card: 'summary_large_image', title, description, images: [twitterImage] },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}
