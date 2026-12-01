'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

import { hasPermission } from '@/libs/permissions';
import type { PermissionRequest } from '@/libs/permissions';

interface OrgValue {
  org: { id: string; name: string; slug: string };
  role: string;
}

const OrgContextValue = createContext<OrgValue | null>(null);

export function OrgProvider({ value, children }: { value: OrgValue; children: ReactNode }) {
  return <OrgContextValue.Provider value={value}>{children}</OrgContextValue.Provider>;
}

/**
 * Organization context for client-side organization components.
 * @public
 */
export function useOrg(): OrgValue {
  const value = useContext(OrgContextValue);
  if (!value) {
    throw new Error('useOrg must be used inside <OrgProvider>');
  }
  return value;
}

/**
 * Client-side permission check; the server remains the security boundary.
 * @public
 */
export function usePermission(request: PermissionRequest): boolean {
  return hasPermission(useOrg().role, request);
}

export function Can({
  request,
  children,
  fallback = null,
}: {
  request: PermissionRequest;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return usePermission(request) ? children : fallback;
}
