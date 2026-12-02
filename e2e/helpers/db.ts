import { setTimeout as sleep } from 'node:timers/promises';

import { Pool } from 'pg';
import type { QueryResultRow } from 'pg';

async function executeQuery<T extends QueryResultRow>(sql: string, params: unknown[]) {
  const pool = new Pool({
    connectionString: 'postgres://postgres:postgres@127.0.0.1:5434/postgres',
    max: 1,
  });
  try {
    const { rows } = await pool.query<T>(sql, params);
    return rows;
  } finally {
    await pool.end();
  }
}

async function retryQuery<T extends QueryResultRow>(
  sql: string,
  params: unknown[],
  attempt: number,
): Promise<T[]> {
  try {
    return await executeQuery<T>(sql, params);
  } catch (error) {
    if (attempt >= 5) {
      throw error;
    }
    await sleep(300);
    return retryQuery<T>(sql, params, attempt + 1);
  }
}

/** Setup and assertion queries while PGlite serializes connections; specs should only read. */
export function queryDb<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return retryQuery<T>(sql, params, 0);
}
