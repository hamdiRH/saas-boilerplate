import './_env';
import { hashPassword } from 'better-auth/crypto';

import { Env } from '../src/libs/env';

const main = async (): Promise<void> => {
  const { DEMO_PASSWORD, isSeedAllowed } = await import('../src/db/seed');
  const { FULL_SEED_ACCOUNTS, seedFull } = await import('../src/db/seed-full');

  // 🔒 The demo user has a public password: never seed anything that is not a local database.
  if (
    !isSeedAllowed({
      databaseUrl: Env.DATABASE_URL,
      nodeEnv: Env.NODE_ENV,
      port: Env.DB_SERVER_PORT,
    })
  ) {
    console.error('❌ Refusing to seed: db:seed:full only runs against a LOCAL database.');
    process.exit(1);
  }

  const { db } = await import('../src/db/client');

  await seedFull(db, { hashPassword });
  console.info(`Full test data seeded. Every account uses the password: ${DEMO_PASSWORD}`);
  for (const account of FULL_SEED_ACCOUNTS) {
    console.info(`  ${account.email.padEnd(26)} ${account.note}`);
  }
  process.exit(0);
};

const run = async (): Promise<void> => {
  try {
    await main();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('❌ Seed failed:', message);
    process.exitCode = 1;
  }
};

void run();
