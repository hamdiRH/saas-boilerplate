import { defineConfig, devices } from '@playwright/test';

import { appEnv, baseURL, E2E_DB_PORT } from './e2e/env';

const isCI = !!process.env.CI;
const usePrebuiltBuild = process.env.E2E_PREBUILT === '1';

const useDevServer = !isCI && process.env.E2E_DEV === '1';
let appCommand = 'pnpm build && pnpm start';
if (usePrebuiltBuild) {
  appCommand = 'pnpm start';
}
if (useDevServer) {
  appCommand = 'pnpm dev:web';
}

export default defineConfig({
  forbidOnly: isCI,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  globalSetup: './e2e/global-setup.ts',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  reporter: isCI ? [['html', { open: 'never' }], ['github']] : 'list',
  retries: isCI ? 1 : 0,
  testDir: 'e2e',
  testIgnore: ['**/visual/**'],
  timeout: 60_000,
  // The embedded PGlite socket server serializes database connections.
  workers: 1,
  use: { baseURL, trace: 'on-first-retry' },
  webServer: [
    {
      command: 'pnpm db:server',
      env: { DB_DATA_DIR: './local.e2e.db', DB_SERVER_PORT: String(E2E_DB_PORT) },
      port: E2E_DB_PORT,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
    {
      command: appCommand,
      env: appEnv,
      reuseExistingServer: false,
      timeout: 300_000,
      url: baseURL,
    },
  ],
});
