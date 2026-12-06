import type { ReactNode } from 'react';
import { Suspense } from 'react';

import { AnalyticsIdentity } from '@/components/analytics/analytics-identity';
import { OrgProvider } from '@/components/org/org-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { requireOrgMember } from '@/data/authz';

interface OrgLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string; orgSlug: string }>;
}

async function OrgLayoutContent({ children, params }: OrgLayoutProps) {
  const { orgSlug } = await params;
  const { org, member, session } = await requireOrgMember(orgSlug);

  return (
    <OrgProvider value={{ org, role: member.role }}>
      {session.session.impersonatedBy ? null : (
        <AnalyticsIdentity userId={session.user.id} orgId={org.id} />
      )}
      {children}
    </OrgProvider>
  );
}

export default function OrgLayout(props: OrgLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden="true">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
      }
    >
      <OrgLayoutContent {...props} />
    </Suspense>
  );
}
