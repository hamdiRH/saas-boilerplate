import type { ReactNode } from 'react';

import { requireOrgMember } from '@/data/authz';

export default async function OrgLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  await requireOrgMember(orgSlug);
  return children;
}
