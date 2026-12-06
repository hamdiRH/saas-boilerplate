// Seeds a PREVIEW database only when it has no users yet, so redeploying a preview never duplicates data.
// `pnpm db:seed` refuses every non-local database on purpose (the demo password is public). Previews are the
// one exception, and only behind Vercel Authentication: this script therefore checks VERCEL_ENV itself and
// refuses everything else, production included.
import './_env';
import { hashPassword } from 'better-auth/crypto';
import { Pool } from 'pg';

const main = async (): Promise<void> => {
  if (process.env.VERCEL_ENV !== 'preview') {
    console.error('❌ Refusing to seed: seed-if-empty only runs on Vercel preview deployments.');
    process.exit(1);
  }

  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('No database URL');
  }

  const pool = new Pool({ connectionString, max: 1 });
  let users = 0;
  try {
    const { rows } = await pool.query<{ count: number }>(
      'select count(*)::int as count from "user"',
    );
    users = rows[0]?.count ?? 0;
  } finally {
    await pool.end();
  }

  if (users > 0) {
    console.info('Database already has users — not seeding.');
    return;
  }

  const { seed } = await import('../src/db/seed');
  const { db } = await import('../src/db/client');
  await seed(db, { hashPassword });
  console.info('Seeded the preview database with the demo accounts.');
};

const run = async (): Promise<void> => {
  try {
    await main();
    process.exit(process.exitCode ?? 0);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('❌ Preview seed failed:', message);
    process.exit(1);
  }
};

void run();
