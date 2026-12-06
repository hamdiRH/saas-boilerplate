import type { MetadataRoute } from 'next';

import { brand } from '@/config/brand';
import { PWA_BRAND, PWA_ICONS } from '@/libs/pwa/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: PWA_BRAND.backgroundColor,
    description: PWA_BRAND.description,
    display: 'standalone',
    icons: [
      ...PWA_ICONS.map((icon) => ({ ...icon })),
      { src: '/icon', sizes: '512x512', type: 'image/png' },
    ],
    id: '/',
    lang: PWA_BRAND.lang,
    name: brand.name,
    scope: '/',
    short_name: brand.name.slice(0, 12),
    start_url: PWA_BRAND.startUrl,
    theme_color: PWA_BRAND.themeColor,
  };
}
