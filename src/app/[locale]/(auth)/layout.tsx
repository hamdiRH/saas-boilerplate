import { ShieldCheck, Users, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/layout/icon-tile';
import { Logo } from '@/components/layout/logo';
import { Link } from '@/i18n/navigation';

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const t = await getTranslations({ locale: locale as 'en' | 'fr', namespace: 'auth.layout' });
  const features = [
    { icon: Zap, label: t('fast'), tone: 'brand' },
    { icon: ShieldCheck, label: t('secure'), tone: 'info' },
    { icon: Users, label: t('teams'), tone: 'success' },
  ] as const;

  return (
    <div className="hero-glow grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between p-12 lg:flex">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
        <div className="max-w-md space-y-8">
          <div className="space-y-4">
            <p className="text-display font-bold">{t('tagline')}</p>
            <p className="text-muted-foreground text-lg">{t('subtitle')}</p>
          </div>
          <ul className="space-y-4">
            {features.map(({ icon, label, tone }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium">
                <IconTile icon={icon} tone={tone} size="sm" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <span />
      </aside>
      <main id="main" tabIndex={-1} className="flex items-center justify-center p-4 sm:p-8">
        <div className="surface w-full max-w-md space-y-6 rounded-2xl p-6 shadow-2xl sm:p-8">
          <Link href="/" className="inline-flex lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
