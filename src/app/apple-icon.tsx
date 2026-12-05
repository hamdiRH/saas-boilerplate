/* oxlint-disable shadcn/no-inline-styles -- ImageResponse requires inline styles for generated icons. */
import { ImageResponse } from 'next/og';

import { brand } from '@/config/brand';
import { PWA_BRAND } from '@/libs/pwa/brand';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: 'center',
        background: `linear-gradient(135deg, ${PWA_BRAND.themeColor} 0%, #8B5CF6 100%)`,
        borderRadius: 0,
        color: '#FFFFFF',
        display: 'flex',
        fontFamily: 'Arial',
        fontSize: 112,
        fontWeight: 700,
        height: '100%',
        justifyContent: 'center',
        letterSpacing: '-0.08em',
        width: '100%',
      }}
    >
      {brand.name.charAt(0).toUpperCase()}
    </div>,
    size,
  );
}
