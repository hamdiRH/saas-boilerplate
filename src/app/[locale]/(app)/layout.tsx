import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Suspense } from 'react';

import { ImpersonationBanner } from '@/components/admin/impersonation-banner';
import { AnalyticsIdentity } from '@/components/analytics/analytics-identity';
import { Logo } from '@/components/layout/logo';
import { MobileNav } from '@/components/layout/mobile-nav';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { UserMenu } from '@/components/layout/user-menu';
import { AppNav } from '@/components/org/app-nav';
import { OrgSwitcher } from '@/components/org/org-switcher';
import { Skeleton } from '@/components/ui/skeleton';
import { listMyOrganizations } from '@/data/organizations';
import { requireSession } from '@/data/session';
import { Link } from '@/i18n/navigation';

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  // cached per request; pages call it too
  const session = await requireSession();
  const { user } = session;
  const organizations = await listMyOrganizations();

  return (
    <>
      {session.session.impersonatedBy ? null : <AnalyticsIdentity userId={session.user.id} />}
      <ImpersonationBanner />
      <div className="flex min-h-screen">
        <aside className="bg-sidebar border-sidebar-border sidebar-glow sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto border-e p-4 md:flex">
          <Link href="/" className="inline-flex px-2 pt-1">
            <Logo />
          </Link>
          <OrgSwitcher
            fullWidth
            organizations={organizations.map(({ id, name, slug }) => ({ id, name, slug }))}
          />
          <AppNav isAdmin={user.role === 'admin'} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="bg-background/70 border-border/60 sticky top-0 z-30 flex h-16 items-center gap-2 border-b px-4 backdrop-blur-xl sm:px-6">
            <MobileNav />
            <div className="md:hidden">
              <OrgSwitcher
                organizations={organizations.map(({ id, name, slug }) => ({ id, name, slug }))}
              />
            </div>
            <div className="ms-auto flex items-center gap-2">
              <ThemeToggle />
              <UserMenu
                isAdmin={user.role === 'admin'}
                user={{ email: user.email, name: user.name }}
              />
            </div>
          </header>
          <main
            id="main"
            tabIndex={-1}
            className="relative min-w-0 flex-1 overflow-x-clip p-4 sm:p-6"
          >
            <div
              aria-hidden
              className="section-glow pointer-events-none absolute inset-x-0 top-0 h-96"
            />
            <div className="relative">{children}</div>
          </main>
        </div>
      </div>
    </>
  );
}

function AppLayoutFallback() {
  return (
    <div className="flex min-h-screen" aria-hidden="true">
      <aside className="hidden w-60 shrink-0 border-e p-4 md:block">
        <Skeleton className="mb-6 h-5 w-32" />
        <Skeleton className="h-8 w-full" />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b px-4">
          <Skeleton className="h-4 w-24" />
        </header>
        <main id="main" tabIndex={-1} className="flex-1 p-6">
          <Skeleton className="h-8 w-40" />
        </main>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppLayoutFallback />}>
      <AuthenticatedAppLayout>{children}</AuthenticatedAppLayout>
    </Suspense>
  );
}
