import type { MetadataRoute } from 'next';

import { PRIVATE_PREFIXES } from '@/config/site';
import type { PublicPage } from '@/config/site';
import { routing } from '@/i18n/routing';
import { pageUrl } from '@/libs/seo';

export function buildSitemap({
  baseUrl,
  pages,
  indexing,
  includeLegal,
  lastModified,
}: {
  baseUrl: string;
  pages: readonly PublicPage[];
  indexing: boolean;
  includeLegal: boolean;
  lastModified: Date;
}): MetadataRoute.Sitemap {
  if (!indexing) {
    return [];
  }

  return pages
    .filter((page) => includeLegal || !page.legal)
    .flatMap((page) =>
      routing.locales.map((locale) => ({
        url: pageUrl(baseUrl, locale, page.path),
        lastModified,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map((code) => [code, pageUrl(baseUrl, code, page.path)]),
          ),
        },
      })),
    );
}

export function buildRobots({
  baseUrl,
  indexing,
}: {
  baseUrl: string;
  indexing: boolean;
}): MetadataRoute.Robots {
  if (!indexing) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }

  const prefixes = routing.locales.flatMap((locale) =>
    PRIVATE_PREFIXES.map(
      (prefix) => `${locale === routing.defaultLocale ? '' : `/${locale}`}${prefix}`,
    ),
  );

  return {
    rules: [{ userAgent: '*', allow: '/', disallow: prefixes }],
    sitemap: new URL('/sitemap.xml', baseUrl).toString(),
  };
}
