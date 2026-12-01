import { getLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { requireAdmin } from '@/data/admin';
import { redirect } from '@/i18n/navigation';

async function AdminContent() {
  await requireAdmin();
  return redirect({ href: '/admin/users', locale: await getLocale() });
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminContent />
    </Suspense>
  );
}
