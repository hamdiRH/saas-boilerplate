import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Link } from '@/i18n/navigation';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('admin');
  return (
    <div className="min-h-screen">
      <header className="bg-muted flex h-14 items-center justify-between border-b px-4">
        <Link href="/admin/users" className="font-semibold">
          {t('consoleTitle')}
        </Link>
        <ThemeToggle />
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl p-6">
        {children}
      </main>
    </div>
  );
}
