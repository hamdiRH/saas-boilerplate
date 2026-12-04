import 'server-only';
import { randomUUID } from 'node:crypto';

import { headers } from 'next/headers';

import { db } from '@/db/client';
import { auditLog } from '@/db/schema';
import type { DbLike } from '@/db/types';
import { Env } from '@/libs/env';

import type { Session } from './session';

type AuditAction =
  | 'impersonation.start'
  | 'impersonation.stop'
  | 'user.ban'
  | 'user.unban'
  | 'user.role_change'
  | 'user.sessions_revoke'
  | 'org.delete'
  | 'org.ownership_transfer';

export interface AuditEvent {
  action: AuditAction;
  actorUserId: string;
  impersonatorId?: string | null;
  organizationId?: string | null;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}

/** The only write helper: the database trigger rejects updates and deletes. */
export async function writeAuditEvent(database: DbLike, event: AuditEvent): Promise<void> {
  await database.insert(auditLog).values({
    id: randomUUID(),
    action: event.action,
    actorUserId: event.actorUserId,
    impersonatorId: event.impersonatorId ?? null,
    organizationId: event.organizationId ?? null,
    targetType: event.targetType ?? null,
    targetId: event.targetId ?? null,
    metadata: event.metadata ?? null,
    ip: event.ip ?? null,
  });
}

/** Captures the account being acted as separately from the administrator acting. */
function actorOf(session: Session) {
  return {
    actorUserId: session.user.id,
    impersonatorId: session.session.impersonatedBy ?? null,
  };
}

export async function audit(
  session: Session,
  event: Omit<AuditEvent, 'actorUserId' | 'impersonatorId' | 'ip'>,
) {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get(Env.AUTH_IP_HEADER);
  await writeAuditEvent(db, {
    ...actorOf(session),
    ...event,
    ip: forwarded?.split(',')[0]?.trim() ?? null,
  });
}
