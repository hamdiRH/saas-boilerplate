import { exec } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';

const execAsync = promisify(exec);
const DATABASE_URL = 'postgres://postgres:postgres@127.0.0.1:5434/postgres';

/** Promotes an existing, verified user through the operator-facing script. */
export async function makeAdmin(email: string) {
  const command = 'pnpm admin:grant';
  // The local PGlite server serializes connections and can reset concurrent clients.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      // oxlint-disable-next-line eslint/no-await-in-loop
      await execAsync(command, {
        env: {
          ...process.env,
          ADMIN_EMAILS: email,
          DATABASE_URL,
          DATABASE_URL_UNPOOLED: DATABASE_URL,
          DB_SERVER_PORT: '5434',
        },
        windowsHide: true,
      });
      return;
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !/ECONNRESET|Connection terminated/u.test(error.message) ||
        attempt === 4
      ) {
        throw error;
      }
      // oxlint-disable-next-line eslint/no-await-in-loop
      await sleep(300);
    }
  }
}
