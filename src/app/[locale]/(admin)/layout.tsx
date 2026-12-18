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
      <header className="bg-sidebar border-sidebar-border sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Logo />
          <Link href="/admin" className="inline-flex">
            <Badge variant="solid">
              <ShieldCheck data-icon="inline-start" />
              {t('consoleTitle')}
            </Badge>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <AdminNav />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
