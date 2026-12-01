import type { ReactNode } from 'react';

import { OrgProvider } from '@/components/org/org-provider';
import { requireOrgMember } from '@/data/authz';

export default async function OrgLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const { org, member } = await requireOrgMember(orgSlug);

  return <OrgProvider value={{ org, role: member.role }}>{children}</OrgProvider>;
}
