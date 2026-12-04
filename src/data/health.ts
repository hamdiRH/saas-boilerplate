import 'server-only';
import { setTimeout as sleep } from 'node:timers/promises';

import { sql } from 'drizzle-orm';

import { db } from '@/db/client';
import { getLogger } from '@/libs/logger';

export type DatabaseStatus = 'ok' | 'fail';

const logger = getLogger('db');

export async function checkDatabase(timeoutMs = 1000): Promise<DatabaseStatus> {
  const controller = new AbortController();

  try {
    const timeout = sleep(timeoutMs, undefined, { signal: controller.signal }).then(() => {
      throw new Error('Database health check timed out');
    });
    await Promise.race([db.execute(sql`select 1`), timeout]);

    return 'ok';
  } catch (error) {
    if (error instanceof Error) {
      logger.error(error, { operation: 'health-check-database' });
    } else {
      logger.error('Database health check failed', {
        error,
        operation: 'health-check-database',
      });
    }
    return 'fail';
  } finally {
    controller.abort();
  }
}
