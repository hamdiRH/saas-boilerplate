import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import { DirectionProvider } from '@radix-ui/react-direction';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import type { ReactNode } from 'react';

import { AnalyticsProvider } from '@/components/analytics/analytics-provider';
import { ConsentBanner } from '@/components/consent/consent-banner';
import { ConsentProvider } from '@/components/consent/consent-provider';
import { SentryReplayConsent } from '@/components/consent/sentry-replay-consent';
import { LazyToaster } from '@/components/layout/lazy-toaster';
import { SkipLink } from '@/components/layout/skip-link';
import { MotionProvider } from '@/components/motion/motion-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { InstallPrompt } from '@/components/pwa/install-prompt';
import { OfflineBanner } from '@/components/pwa/offline-banner';
import { PwaProvider } from '@/components/pwa/pwa-provider';
import { UpdateToast } from '@/components/pwa/update-toast';
import { brand } from '@/config/brand';
import { getDirection } from '@/i18n/direction';
import { routing } from '@/i18n/routing';
import { Env, IS_PRODUCTION } from '@/libs/env';
import { PWA_BRAND } from '@/libs/pwa/brand';
import { DEV_SW_RESET_SCRIPT } from '@/libs/pwa/dev-reset';

import '@/styles/global.css';

const geistMono = localFont({
  src: '../../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2',
  variable: '--font-geist-mono',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  fallback: [
    'ui-monospace',
    'SFMono-Regular',
    'Roboto Mono',
    'Menlo',
    'Monaco',
    'Liberation Mono',
    'DejaVu Sans Mono',
    'Courier New',
    'monospace',
  ],
  weight: '100 900',
});

export function generateMetadata(): Metadata {
  return {
    appleWebApp: { capable: true, statusBarStyle: 'default', title: brand.name },
    applicationName: brand.name,
    description: 'Production-ready SaaS starter',
    metadataBase: new URL(brand.url),
    robots: Env.SITE_INDEXING ? { index: true, follow: true } : { index: false, follow: false },
    title: { default: brand.name, template: `%s · ${brand.name}` },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { color: PWA_BRAND.themeColorLight, media: '(prefers-color-scheme: light)' },
    { color: PWA_BRAND.themeColorDark, media: '(prefers-color-scheme: dark)' },
  ],
};

export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  const dir = Env.NEXT_PUBLIC_FORCE_DIR ?? getDirection(locale);
  return (
    <html
      lang={locale}
      dir={dir}
      data-accent={Env.NEXT_PUBLIC_ACCENT === 'neutral' ? undefined : Env.NEXT_PUBLIC_ACCENT}
      suppressHydrationWarning
    >
      <body className={`${geistMono.variable} antialiased`}>
        <DirectionProvider dir={dir}>
          <NextIntlClientProvider>
            <SkipLink />
            {IS_PRODUCTION ? null : (
              <Script id="pwa-dev-reset" strategy="beforeInteractive">
                {DEV_SW_RESET_SCRIPT}
              </Script>
            )}
            <ConsentProvider>
              <AnalyticsProvider>
                <ThemeProvider
                  attribute="class"
                  defaultTheme="dark"
                  enableSystem
                  disableTransitionOnChange
                >
                  <PwaProvider>
                    <OfflineBanner />
                    <MotionProvider>{children}</MotionProvider>
                    <InstallPrompt />
                    <UpdateToast />
                  </PwaProvider>
                  <LazyToaster />
                  <ConsentBanner />
                  <SentryReplayConsent />
                </ThemeProvider>
              </AnalyticsProvider>
            </ConsentProvider>
          </NextIntlClientProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
