export interface EnvMeta {
  group: string;
  description: string;
  obtain?: string;
}

const social = (provider: string, label: string, where: string): Record<string, EnvMeta> => ({
  [`${provider}_CLIENT_ID`]: {
    group: 'Social sign-in',
    description: `${label} OAuth client ID. The provider is enabled only when both credentials are set.`,
    obtain: where,
  },
  [`${provider}_CLIENT_SECRET`]: {
    group: 'Social sign-in',
    description: `${label} OAuth client secret. Keep this value server-side.`,
    obtain: where,
  },
});

export const ENV_METADATA: Record<string, EnvMeta> = {
  NODE_ENV: {
    group: 'Core',
    description: 'Runtime mode. Set by Next.js and your host; do not set it yourself.',
  },
  NEXT_PUBLIC_APP_URL: {
    group: 'Core',
    description: 'Public base URL used for auth origins, email links, and canonical URLs.',
    obtain: 'Local default: http://localhost:3000 · Production: your application URL',
  },
  NEXT_PUBLIC_APP_NAME: {
    group: 'Core',
    description: 'Product name used in page titles, emails, and the shared brand mark.',
  },
  NEXT_PUBLIC_SUPPORT_EMAIL: {
    group: 'Core',
    description: 'Public support contact shown by the application.',
  },
  APP_VERSION: {
    group: 'Core',
    description: 'Optional application version reported by the health endpoint.',
  },
  LOG_LEVEL: {
    group: 'Core',
    description: 'Minimum application log level: `debug`, `info`, `warning`, or `error`.',
  },

  DATABASE_URL: {
    group: 'Database',
    description:
      'PostgreSQL connection string for the app. Leave empty locally to use the embedded PGlite server; production requires a database.',
    obtain: 'Neon → Connection details (pooled connection for the app)',
  },
  DATABASE_URL_UNPOOLED: {
    group: 'Database',
    description:
      'Direct PostgreSQL connection used for migrations, not normal application queries.',
    obtain: 'Neon → Connection details (direct connection)',
  },
  DB_SERVER_PORT: {
    group: 'Database',
    description: 'Port for the local embedded database socket server.',
  },
  DB_DATA_DIR: {
    group: 'Database',
    description:
      'Local PGlite data directory. E2E and Lighthouse runs can override it for isolation.',
  },

  BETTER_AUTH_SECRET: {
    group: 'Authentication',
    description:
      'At least 32 characters. Signs sessions and protects auth tokens; rotating it signs users out.',
    obtain: '`pnpm setup:env` locally · `openssl rand -base64 32` for a deployment',
  },
  AUTH_RATE_LIMIT: {
    group: 'Authentication',
    description: 'Better Auth rate limiting. Keep enabled outside local development.',
  },
  AUTH_IP_HEADER: {
    group: 'Authentication',
    description: 'Trusted proxy header used to identify the client IP for rate limiting.',
  },
  AUTH_MAGIC_LINK_ENABLED: {
    group: 'Authentication',
    description: 'Enables magic-link sign-in.',
  },
  AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK: {
    group: 'Authentication',
    description: 'Allows magic links to create accounts for previously unknown email addresses.',
  },
  AUTH_EMAIL_OTP_ENABLED: {
    group: 'Authentication',
    description: 'Enables email one-time codes as a two-factor fallback.',
  },
  ADMIN_EMAILS: {
    group: 'Authentication',
    description: 'Comma-separated verified email addresses eligible for `pnpm admin:grant`.',
  },
  ADMIN_REQUIRE_MFA: {
    group: 'Authentication',
    description: 'Requires platform administrators to configure multi-factor authentication.',
  },
  PASSKEY_RP_ID: {
    group: 'Authentication',
    description: 'Passkey relying-party domain. Defaults to the hostname in `NEXT_PUBLIC_APP_URL`.',
  },
  PASSKEY_RP_NAME: {
    group: 'Authentication',
    description: 'Display name for the passkey relying party. Defaults to the product name.',
  },
  TOTP_ISSUER: {
    group: 'Authentication',
    description: 'Issuer name displayed by authenticator apps; defaults to the product name.',
  },
  AUTO_CREATE_PERSONAL_ORG: {
    group: 'Organizations',
    description: 'Creates a personal workspace for a user after signup.',
  },
  ORG_CREATION_LIMIT_PER_USER: {
    group: 'Organizations',
    description: 'Maximum number of organizations a user may create.',
  },
  INVITATION_EXPIRES_DAYS: {
    group: 'Organizations',
    description: 'Number of days before an organization invitation expires.',
  },
  ...social('GOOGLE', 'Google', 'Google Cloud Console → Credentials'),
  ...social('GITHUB', 'GitHub', 'GitHub → Settings → Developer settings → OAuth Apps'),
  ...social('FACEBOOK', 'Facebook', 'Meta for Developers'),
  ...social('TWITTER', 'X / Twitter', 'X Developer Portal'),
  ...social('APPLE', 'Apple', 'Apple Developer → Sign in with Apple'),

  EMAIL_TRANSPORT: {
    group: 'Email',
    description:
      '`console` prints local email, `resend` sends email, and `memory` is for tests. Production must use a real transport.',
  },
  EMAIL_FROM: {
    group: 'Email',
    description: 'Sender address on a domain verified with the email provider.',
  },
  RESEND_API_KEY: {
    group: 'Email',
    description: 'Resend API key, required when `EMAIL_TRANSPORT=resend`.',
    obtain: 'Resend → API Keys',
  },

  NEXT_PUBLIC_SENTRY_DSN: {
    group: 'Observability',
    description: 'Sentry project DSN. Leave empty to disable error reporting.',
    obtain: 'Sentry → Project → Client Keys',
  },
  NEXT_PUBLIC_SENTRY_SPOTLIGHT: {
    group: 'Observability',
    description: 'Sends development Sentry events to a local Spotlight sidecar.',
  },
  SENTRY_ORG: {
    group: 'Observability',
    description: 'Sentry organization slug used during build-time source-map upload.',
  },
  SENTRY_PROJECT: {
    group: 'Observability',
    description: 'Sentry project slug used during build-time source-map upload.',
  },
  SENTRY_AUTH_TOKEN: {
    group: 'Observability',
    description:
      'Build-time token for uploading source maps to Sentry. Never expose it to browsers.',
    obtain: 'Sentry → Settings → Auth Tokens',
  },
  BETTER_STACK_SOURCE_TOKEN: {
    group: 'Observability',
    description: 'Token for the optional Better Stack log sink; configure it with the ingest host.',
    obtain: 'Better Stack → Sources',
  },
  BETTER_STACK_INGESTING_HOST: {
    group: 'Observability',
    description: 'Ingestion host for the optional Better Stack log sink.',
    obtain: 'Better Stack → Sources',
  },

  ARCJET_KEY: {
    group: 'Security',
    description: 'Arcjet site key. Without it, the optional Arcjet protection layer is disabled.',
    obtain: 'Arcjet dashboard',
  },
  ARCJET_MODE: {
    group: 'Security',
    description: '`DRY_RUN` records decisions without blocking; `LIVE` enforces them.',
  },
  CSP_MODE: {
    group: 'Security',
    description: 'Content Security Policy mode: `off`, `report-only`, or `enforce`.',
  },
  ALLOW_LOCAL_SERVICES: {
    group: 'Security',
    description:
      'CI/E2E-only override for local database and email services. Never enable in deployments.',
  },

  NEXT_PUBLIC_POSTHOG_KEY: {
    group: 'Analytics',
    description: 'PostHog project key. Analytics loads only after the visitor consents.',
    obtain: 'PostHog → Project settings',
  },
  NEXT_PUBLIC_POSTHOG_HOST: {
    group: 'Analytics',
    description: 'PostHog cloud region host.',
  },

  SITE_INDEXING: {
    group: 'SEO & presentation',
    description: 'Allows search engines to index the site when enabled for production.',
  },
  LEGAL_NOINDEX: {
    group: 'SEO & presentation',
    description: 'Keeps legal template pages out of search results until they have been reviewed.',
  },
  NEXT_PUBLIC_ACCENT: {
    group: 'SEO & presentation',
    description: 'Theme accent preset: `neutral`, `blue`, or `green`.',
  },
  NEXT_PUBLIC_FORCE_DIR: {
    group: 'SEO & presentation',
    description: 'Build-time review override that forces every locale to render `ltr` or `rtl`.',
  },

  PUSH_ENABLED: {
    group: 'Web push',
    description: 'Enables push notifications when the VAPID key pair and subject are configured.',
  },
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: {
    group: 'Web push',
    description: 'Public half of the VAPID key pair, safe to include in browser code.',
    obtain: '`pnpm exec web-push generate-vapid-keys`',
  },
  VAPID_PRIVATE_KEY: {
    group: 'Web push',
    description: 'Private VAPID key. Server-only; never expose or commit it.',
    obtain: '`pnpm exec web-push generate-vapid-keys`',
  },
  VAPID_SUBJECT: {
    group: 'Web push',
    description: 'Contact URI for push services, such as `mailto:ops@example.com`.',
  },

  NEXT_PUBLIC_PWA_ENABLED: {
    group: 'Progressive web app',
    description: 'Build-time PWA switch. Set to `false` to ship a worker that unregisters itself.',
  },
};
