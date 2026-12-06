/* oxlint-disable shadcn/no-inline-styles -- ImageResponse requires inline styles for generated images. */
import { ImageResponse } from 'next/og';

import { brand } from '@/config/brand';
import type { routing } from '@/i18n/routing';
import { PWA_BRAND } from '@/libs/pwa/brand';
import englishMessages from '@/locales/en.json';
import frenchMessages from '@/locales/fr.json';

const OG_SIZE = { width: 1200, height: 630 } as const;

type Locale = (typeof routing.locales)[number];

export function renderOgImage(locale: Locale) {
  // Metadata image routes are Route Handlers, where next-intl cannot currently read root params.
  const messages = locale === 'fr' ? frenchMessages.meta : englishMessages.meta;
  const title = messages.home.title.replaceAll('{appName}', brand.name);
  const description = messages.home.description.replaceAll('{appName}', brand.name);

  return new ImageResponse(
    <div
      style={{
        alignItems: 'stretch',
        background: `linear-gradient(135deg, ${PWA_BRAND.backgroundColor} 0%, #312E81 55%, ${PWA_BRAND.themeColor} 100%)`,
        color: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        justifyContent: 'space-between',
        padding: 72,
        width: '100%',
      }}
    >
      <div style={{ fontSize: 40, fontWeight: 700 }}>{brand.name}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 32, opacity: 0.8 }}>{description}</div>
      </div>
    </div>,
    OG_SIZE,
  );
}
