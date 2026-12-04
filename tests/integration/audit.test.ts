import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { writeAuditEvent } from '@/data/audit';
import { auditLog } from '@/db/schema';

import { createTestDb } from '../utils/test-db';
import type { TestDb } from '../utils/test-db';

let db: TestDb;
let destroy: () => Promise<void>;

async function expectAppendOnly(operation: Promise<unknown>) {
  let caught: unknown;
  try {
    await operation;
  } catch (error) {
    caught = error;
  }
  if (!(caught instanceof Error)) {
    throw new TypeError('Expected the audit table operation to fail');
  }

  const { cause, message } = caught;
  const messages = [message];
  let nestedCause = cause;
  while (nestedCause instanceof Error) {
    const { cause: nextCause, message: causeMessage } = nestedCause;
    messages.push(causeMessage);
    nestedCause = nextCause;
  }
  expect(messages.join(' ')).toMatch(/append-only/u);
}

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
}, 30_000);
afterAll(() => destroy());

it('records events, including who impersonated whom', async () => {
  await writeAuditEvent(db, {
    action: 'impersonation.start',
    actorUserId: 'target-1',
    impersonatorId: 'admin-1',
    targetType: 'user',
    targetId: 'target-1',
    metadata: { reason: 'support ticket 42' },
  });

  const [row] = await db.select().from(auditLog).where(eq(auditLog.targetId, 'target-1'));
  expect(row).toMatchObject({
    action: 'impersonation.start',
    impersonatorId: 'admin-1',
    metadata: { reason: 'support ticket 42' },
  });
});

it('rejects updates and deletes at the database level', async () => {
  await writeAuditEvent(db, {
    action: 'user.ban',
    actorUserId: 'admin-1',
    targetType: 'user',
    targetId: 'victim',
  });

  await expectAppendOnly(
    db.update(auditLog).set({ action: 'user.unban' }).where(eq(auditLog.targetId, 'victim')),
  );
  await expectAppendOnly(db.delete(auditLog).where(eq(auditLog.targetId, 'victim')));
  const rows = await db.select().from(auditLog).where(eq(auditLog.targetId, 'victim'));
  expect(rows).toHaveLength(1);
});
