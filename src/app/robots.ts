import type { MetadataRoute } from 'next';

import { brand } from '@/config/brand';
import { Env } from '@/libs/env';
import { buildRobots } from '@/libs/sitemap';

export default function robots(): MetadataRoute.Robots {
  return buildRobots({ baseUrl: brand.url, indexing: Env.SITE_INDEXING });
}
