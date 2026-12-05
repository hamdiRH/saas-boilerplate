export interface HeaderEntry {
  key: string;
  value: string;
}

/**
 * Baseline response headers for every route. A Content-Security-Policy is added in Sprint 6
 * (its `frame-ancestors` will supersede X-Frame-Options).
 */
export function buildSecurityHeaders({ production }: { production: boolean }): HeaderEntry[] {
  const headers: HeaderEntry[] = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: [
        'camera=()',
        'microphone=()',
        'geolocation=()',
        'payment=()',
        'usb=()',
        'publickey-credentials-get=(self)',
        'publickey-credentials-create=(self)',
      ].join(', '),
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];

  if (production) {
    headers.push({
      key: 'Strict-Transport-Security',
      value: 'max-age=63072000; includeSubDomains; preload',
    });
  }

  return headers;
}
