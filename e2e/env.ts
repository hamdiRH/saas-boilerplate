export const E2E_PORT = 3100;
export const E2E_DB_PORT = 5434;
export const baseURL = `http://localhost:${E2E_PORT}`;
export const isRtlE2e = process.env.E2E_RTL === '1';

export const appEnv = {
  ALLOW_LOCAL_SERVICES: 'true',
  AUTH_RATE_LIMIT: 'on',
  CSP_MODE: 'enforce',
  DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${E2E_DB_PORT}/postgres`,
  DATABASE_URL_UNPOOLED: `postgres://postgres:postgres@127.0.0.1:${E2E_DB_PORT}/postgres`,
  DB_SERVER_PORT: String(E2E_DB_PORT),
  EMAIL_TRANSPORT: 'console',
  GITHUB_CLIENT_ID: 'e2e-github-id',
  GITHUB_CLIENT_SECRET: 'e2e-github-secret',
  HOSTNAME: '0.0.0.0',
  LEGAL_NOINDEX: 'true',
  NEXT_PUBLIC_APP_NAME: 'Nexora',
  NEXT_PUBLIC_APP_URL: baseURL,
  NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
  NEXT_PUBLIC_POSTHOG_KEY: 'phc_e2e_dummy',
  NEXT_PUBLIC_SENTRY_DSN: 'https://public@o0.ingest.sentry.io/0',
  PORT: String(E2E_PORT),
  SITE_INDEXING: 'true',
  ...(isRtlE2e ? { NEXT_PUBLIC_FORCE_DIR: 'rtl' } : {}),
};
