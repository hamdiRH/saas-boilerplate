/* oxlint-disable shadcn/no-inline-styles, shadcn/no-raw-colors -- ImageResponse requires inline styles for generated icons. */
import { ImageResponse } from 'next/og';

import { MARK_GLYPH, MARK_GLYPH_TRANSFORM } from '@/libs/brand-mark';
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
      <svg viewBox="0 0 32 32" width={140} height={140}>
        <path d={MARK_GLYPH} transform={MARK_GLYPH_TRANSFORM} fill="#FFFFFF" />
        <circle cx="25.6" cy="6.4" r="1.7" fill="#FFFFFF" />
      </svg>
    </div>,
    size,
  );
}
