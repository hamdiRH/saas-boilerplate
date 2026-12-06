import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

import { appEnv, baseURL, E2E_DB_PORT } from '../e2e/env';

const env = {
  ...process.env,
  ...appEnv,
  DB_DATA_DIR: './local.lhci.db',
  NEXT_PUBLIC_POSTHOG_KEY: '',
  NEXT_PUBLIC_SENTRY_DSN: '',
};
const children: ChildProcess[] = [];

function start(command: string, extra: Record<string, string> = {}): ChildProcess {
  const child = spawn(command, {
    shell: true,
    stdio: 'inherit',
    env: { ...env, ...extra },
    detached: process.platform !== 'win32',
  });
  children.push(child);
  return child;
}

function stopAll(): void {
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) {
      continue;
    }

    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      continue;
    }

    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ESRCH'
      ) {
        continue;
      }
      throw error;
    }
  }
}

async function waitFor(url: string, timeoutMs = 120_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  const check = async (): Promise<void> => {
    if (Date.now() >= deadline) {
      throw new Error(`Timed out waiting for ${url}`);
    }

    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // The service is not ready yet; the timeout reports a persistent failure.
    }
    await delay(1000);
    await check();
  };
  await check();
}

async function main(): Promise<number> {
  if (!process.env.LH_PREBUILT) {
    const build = spawnSync('pnpm build', { shell: true, stdio: 'inherit', env });
    if (build.status !== 0) {
      throw new Error('Production build failed');
    }
  }

  start('pnpm db:server', { DB_SERVER_PORT: String(E2E_DB_PORT) });
  start('pnpm start');
  await waitFor(`${baseURL}/api/health`);

  const lighthouse = spawnSync('pnpm lighthouse:ci', {
    shell: true,
    stdio: 'inherit',
    env,
  });
  if (lighthouse.error) {
    throw lighthouse.error;
  }
  return lighthouse.status ?? 1;
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    stopAll();
    process.exit(signal === 'SIGINT' ? 130 : 143);
  });
}

async function run(): Promise<void> {
  try {
    process.exitCode = await main();
  } finally {
    stopAll();
  }
}

void run();
