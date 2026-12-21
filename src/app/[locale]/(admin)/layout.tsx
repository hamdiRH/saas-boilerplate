import { ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { AdminNav } from '@/components/admin/admin-nav';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/navigation';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('admin');
  return (
    <div className="min-h-screen">
      <header className="bg-background/70 border-border/60 sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-4">
          <Logo />
          <Link href="/admin" className="hidden sm:inline-flex">
            <Badge variant="solid">
              <ShieldCheck data-icon="inline-start" />
              {t('consoleTitle')}
            </Badge>
          </Link>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <AdminNav />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="relative overflow-x-clip">
        <div
          aria-hidden
          className="section-glow pointer-events-none absolute inset-x-0 top-0 h-80"
        />
        <div className="relative mx-auto max-w-7xl p-4 sm:p-6">{children}</div>
      </main>
    </div>
  );
}
