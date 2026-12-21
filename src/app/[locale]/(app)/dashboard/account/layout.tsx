import type { ReactNode } from 'react';

import { AccountNav } from '@/components/account/account-nav';
import { Stagger } from '@/components/motion/motion';

// NOT a guard: each page below calls requireSession() itself.
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Stagger className="mx-auto max-w-3xl space-y-6">
      <AccountNav />
      {children}
    </Stagger>
  );
}
