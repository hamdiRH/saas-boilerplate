import { getTranslations } from 'next-intl/server';

import { StopImpersonationButton } from '@/components/admin/stop-impersonation-button';
import { getSession } from '@/data/session';

export async function ImpersonationBanner() {
  const session = await getSession();
  if (!session?.session.impersonatedBy) {
    return null;
  }

  const t = await getTranslations('admin.banner');
  return (
    <output className="bg-warning text-warning-foreground sticky top-0 z-50 flex items-center justify-center gap-4 px-4 py-2 text-sm font-medium">
      <span>
        {t('text', { name: session.user.name || session.user.email, email: session.user.email })}
      </span>
      <StopImpersonationButton />
    </output>
  );
}
