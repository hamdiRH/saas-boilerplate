import { connection } from 'next/server';

import { checkDatabase } from '@/data/health';
import { Env } from '@/libs/env';

import packageJson from '../../../../package.json';

export async function GET() {
  await connection();

  const database = await checkDatabase();
  const healthy = database === 'ok';

  return Response.json(
    {
      status: healthy ? 'ok' : 'error',
      version: Env.APP_VERSION ?? packageJson.version,
      db: database,
      time: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
