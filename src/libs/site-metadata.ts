import 'server-only';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { Env } from '@/libs/env';
import { buildMetadata } from '@/libs/seo';

type PageKey =
  | 'home'
  | 'pricing'
  | 'about'
  | 'contact'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'signIn'
  | 'signUp'
  | 'forgotPassword';

export async function siteMetadata({
  locale: requestedLocale,
  key,
  path,
  legal = false,
  noindex = false,
}: {
  locale: string;
  key: PageKey;
  path: string;
  legal?: boolean;
  noindex?: boolean;
}): Promise<Metadata> {
  if (!hasLocale(routing.locales, requestedLocale)) {
    notFound();
  }

  const locale = requestedLocale;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const indexable = Env.SITE_INDEXING && !noindex && !(legal && Env.LEGAL_NOINDEX);

  return buildMetadata({
    baseUrl: brand.url,
    siteName: brand.name,
    locale,
    path,
    title: t(`${key}.title`, { appName: brand.name }),
    description: t(`${key}.description`, { appName: brand.name }),
    absoluteTitle: key === 'home',
    indexable,
  });
}
