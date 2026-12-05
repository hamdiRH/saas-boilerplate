import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const usePrebuiltBuild = process.env.E2E_PREBUILT === '1';
const E2E_PORT = 3100;
const E2E_DB_PORT = 5434;
const baseURL = `http://localhost:${E2E_PORT}`;

const appEnv = {
  ALLOW_LOCAL_SERVICES: 'true',
  AUTH_RATE_LIMIT: 'on',
  DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${E2E_DB_PORT}/postgres`,
  DATABASE_URL_UNPOOLED: `postgres://postgres:postgres@127.0.0.1:${E2E_DB_PORT}/postgres`,
  DB_SERVER_PORT: String(E2E_DB_PORT),
  EMAIL_TRANSPORT: 'console',
  CSP_MODE: 'enforce',
  NEXT_PUBLIC_POSTHOG_KEY: 'phc_e2e_dummy',
  NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
  NEXT_PUBLIC_SENTRY_DSN: 'https://public@o0.ingest.sentry.io/0',
  // Git Bash sets HOSTNAME to the PC name; Next standalone would bind to that, not localhost.
  HOSTNAME: '0.0.0.0',
  NEXT_PUBLIC_APP_NAME: 'Nexora',
  NEXT_PUBLIC_APP_URL: baseURL,
  SITE_INDEXING: 'true',
  LEGAL_NOINDEX: 'true',
  PORT: String(E2E_PORT),
  // Dummy values: they only make the GitHub button appear — we never complete a real OAuth flow
  GITHUB_CLIENT_ID: 'e2e-github-id',
  GITHUB_CLIENT_SECRET: 'e2e-github-secret',
};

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
