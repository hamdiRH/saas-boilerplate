import './_env';
import { Pool } from 'pg';

import { buildPoolConfig } from '../src/db/pool-config';

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    console.log('ADMIN_EMAILS is empty — nothing to do.');
    return;
  }

  const pool = new Pool(
    buildPoolConfig(
      process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
      Number(process.env.DB_SERVER_PORT ?? 5433),
    ),
  );

  try {
    const results = await Promise.all(
      emails.map(async (email) => {
        const { rowCount } = await pool.query(
          'UPDATE "user" SET role = $1, updated_at = now() WHERE lower(email) = $2 AND email_verified = true',
          ['admin', email],
        );
        return { email, rowCount };
      }),
    );
    for (const { email, rowCount } of results) {
      console.log(
        rowCount
          ? `${email} is a platform admin`
          : `${email}: no verified user with this email (yet)`,
      );
    }
  } finally {
    await pool.end();
  }
}

async function run() {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

void run();
