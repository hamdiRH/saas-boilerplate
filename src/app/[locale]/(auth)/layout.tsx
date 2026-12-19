import { ShieldCheck, Users, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import type { ReactNode } from 'react';

import { AuthIllustration } from '@/components/auth/auth-illustration';
import { Logo } from '@/components/layout/logo';
import { Link } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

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
    { icon: Zap, label: t('fast'), neon: 'neon-brand' },
    { icon: ShieldCheck, label: t('secure'), neon: 'neon-info' },
    { icon: Users, label: t('teams'), neon: 'neon-success' },
  ] as const;

  return (
    <div className="hero-glow relative grid min-h-screen overflow-hidden lg:grid-cols-2">
      <div aria-hidden className="neon-grid absolute inset-0" />
      <div aria-hidden className="neon-stars absolute inset-0" />
      <aside className="relative hidden flex-col justify-between gap-8 p-12 lg:flex">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
        <div className="mx-auto w-full max-w-md space-y-8">
          <AuthIllustration className="max-w-xs" />
          <div className="space-y-3">
            <p className="text-display font-bold text-balance">
              <span className="text-gradient-accent neon-text">{t('tagline')}</span>
            </p>
            <p className="text-muted-foreground text-lg">{t('subtitle')}</p>
          </div>
          <ul className="space-y-3">
            {features.map(({ icon: Icon, label, neon }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium">
                <span
                  aria-hidden
                  className={cn('neon-tile grid size-9 place-items-center rounded-xl', neon)}
                >
                  <Icon className="neon-icon size-4" strokeWidth={2} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <span />
      </aside>
      <main
        id="main"
        tabIndex={-1}
        className="relative flex items-center justify-center p-4 sm:p-8"
      >
        <div aria-hidden className="section-glow absolute inset-0" />
        <div className="surface neon-card neon-brand relative w-full max-w-md space-y-6 rounded-3xl p-6 shadow-2xl sm:p-8">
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
