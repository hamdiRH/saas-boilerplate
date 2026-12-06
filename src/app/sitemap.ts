import type { MetadataRoute } from 'next';

import { brand } from '@/config/brand';
import { PUBLIC_PAGES } from '@/config/site';
import { Env } from '@/libs/env';
import { buildSitemap } from '@/libs/sitemap';

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap({
    baseUrl: brand.url,
    pages: PUBLIC_PAGES,
    indexing: Env.SITE_INDEXING,
    includeLegal: !Env.LEGAL_NOINDEX,
    lastModified: new Date(),
  });
}
