/* oxlint-disable shadcn/no-inline-styles, shadcn/no-raw-colors -- ImageResponse requires inline styles for generated icons. */
import { ImageResponse } from 'next/og';

import { MARK_LAYERS, MARK_VIEWBOX } from '@/libs/brand-mark';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: 'center',
        background: 'linear-gradient(145deg, #171b32 0%, #090b18 100%)',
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
      <svg viewBox={MARK_VIEWBOX} width={130} height={130}>
        {MARK_LAYERS.map((layer) => (
          <path key={layer.tone} d={layer.d} fill={layer.fill} opacity={layer.opacity} />
        ))}
      </svg>
    </div>,
    size,
  );
}
