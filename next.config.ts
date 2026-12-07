import bundleAnalyzer from '@next/bundle-analyzer';
// @strip:sentry:start
import { withSentryConfig } from '@sentry/nextjs/config';
// @strip:sentry:end
import { createJiti } from 'jiti';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// @strip:sentry:start
import { Env } from './src/libs/env';
// @strip:sentry:end
import type { buildSecurityHeaders as buildSecurityHeadersType } from './src/libs/security-headers';

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });

const jiti = createJiti(import.meta.url);
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
// @strip:posthog:start
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com';
const posthogAssets = posthogHost.replace('.i.posthog.com', '-assets.i.posthog.com');
// @strip:posthog:end

const nextConfig: NextConfig = {
  cacheComponents: true,
  // @strip:posthog:start
  skipTrailingSlashRedirect: true,
  // @strip:posthog:end
  experimental: {
    agentFeedback: true,
    useOffline: true,
  },
  async headers() {
    const { buildSecurityHeaders } = await jiti.import<{
      buildSecurityHeaders: typeof buildSecurityHeadersType;
    }>('./src/libs/security-headers');

    return [
      {
        headers: buildSecurityHeaders({
          production: process.env.NODE_ENV === 'production',
        }),
        source: '/:path*',
      },
      {
        // The worker must always be revalidated so updates reach users, and may never be sniffed or framed.
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
        source: '/sw.js',
      },
    ];
  },
  // @strip:posthog:start
  rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: `${posthogAssets}/static/:path*`,
      },
      {
        source: '/ingest/:path*',
        destination: `${posthogHost}/:path*`,
      },
    ];
  },
  // @strip:posthog:end
  output: 'standalone',
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    rules: {
      '*.css': {
        as: '*.css',
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
  typedRoutes: true,
};

// Validate environment variables without top-level await.
const validateEnvironment = async (): Promise<void> => {
  try {
    await jiti.import('./src/libs/env');
  } catch (error) {
    console.error('Environment validation failed:', error);
    process.exit(1);
  }
};

void validateEnvironment();

const config = withBundleAnalyzer(withNextIntl(nextConfig));

// @strip:sentry:start
export default withSentryConfig(config, {
  org: Env.SENTRY_ORG,
  project: Env.SENTRY_PROJECT,
  authToken: Env.SENTRY_AUTH_TOKEN,
  silent: !Env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
});
// @strip:sentry:end
