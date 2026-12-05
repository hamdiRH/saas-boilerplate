import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AuthLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 rounded-lg border p-6 shadow-sm">{children}</div>
    </main>
  );
}

export default AuthLayout;
