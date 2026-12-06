# Environment variables

The application validates configuration in one typed module, [`src/libs/env.ts`](../../src/libs/env.ts). It separates browser-safe values from server-only values, and the environment-usage check prevents application code from reading `process.env` elsewhere.

Start from the committed `.env.example`, then create your ignored `.env.local`:

```bash
cp .env.example .env.local
pnpm setup:env
```

`pnpm setup:env` generates a random `BETTER_AUTH_SECRET` if one is not already present. Do not commit `.env.local` or put secrets in `NEXT_PUBLIC_*` variables.

<!-- env:start -->

### Core

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `APP_VERSION` | server | no | — | Optional application version reported by the health endpoint. | — |
| `LOG_LEVEL` | server | no | `'info'` | Minimum application log level: `debug`, `info`, `warning`, or `error`. | — |
| `NEXT_PUBLIC_APP_NAME` | client | no | `'Nexora'` | Product name used in page titles, emails, and the shared brand mark. | — |
| `NEXT_PUBLIC_APP_URL` | client | **yes** | — | Public base URL used for auth origins, email links, and canonical URLs. | Local default: http://localhost:3000 · Production: your application URL |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | client | no | `'support@example.com'` | Public support contact shown by the application. | — |
| `NODE_ENV` | server | no | `'development'` | Runtime mode. Set by Next.js and your host; do not set it yourself. | — |

### Database

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `DATABASE_URL` | server | no | — | PostgreSQL connection string for the app. Leave empty locally to use the embedded PGlite server; production requires a database. | Neon → Connection details (pooled connection for the app) |
| `DATABASE_URL_UNPOOLED` | server | no | — | Direct PostgreSQL connection used for migrations, not normal application queries. | Neon → Connection details (direct connection) |
| `DB_DATA_DIR` | server | no | — | Local PGlite data directory. E2E and Lighthouse runs can override it for isolation. | — |
| `DB_SERVER_PORT` | server | no | `5433` | Port for the local embedded database socket server. | — |

### Authentication

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `ADMIN_EMAILS` | server | no | — | Comma-separated verified email addresses eligible for `pnpm admin:grant`. | — |
| `ADMIN_REQUIRE_MFA` | server | no | `'false'` | Requires platform administrators to configure multi-factor authentication. | — |
| `AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK` | server | no | `'true'` | Allows magic links to create accounts for previously unknown email addresses. | — |
| `AUTH_EMAIL_OTP_ENABLED` | server | no | `'false'` | Enables email one-time codes as a two-factor fallback. | — |
| `AUTH_IP_HEADER` | server | no | `'x-forwarded-for'` | Trusted proxy header used to identify the client IP for rate limiting. | — |
| `AUTH_MAGIC_LINK_ENABLED` | server | no | `'true'` | Enables magic-link sign-in. | — |
| `AUTH_RATE_LIMIT` | server | no | `'on'` | Better Auth rate limiting. Keep enabled outside local development. | — |
| `BETTER_AUTH_SECRET` | server | **yes** | — | At least 32 characters. Signs sessions and protects auth tokens; rotating it signs users out. | `pnpm setup:env` locally · `openssl rand -base64 32` for a deployment |
| `PASSKEY_RP_ID` | server | no | — | Passkey relying-party domain. Defaults to the hostname in `NEXT_PUBLIC_APP_URL`. | — |
| `PASSKEY_RP_NAME` | server | no | — | Display name for the passkey relying party. Defaults to the product name. | — |
| `TOTP_ISSUER` | server | no | — | Issuer name displayed by authenticator apps; defaults to the product name. | — |

### Organizations

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `AUTO_CREATE_PERSONAL_ORG` | server | no | `'true'` | Creates a personal workspace for a user after signup. | — |
| `INVITATION_EXPIRES_DAYS` | server | no | `7` | Number of days before an organization invitation expires. | — |
| `ORG_CREATION_LIMIT_PER_USER` | server | no | `5` | Maximum number of organizations a user may create. | — |

### Social sign-in

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `APPLE_CLIENT_ID` | server | no | — | Apple OAuth client ID. The provider is enabled only when both credentials are set. | Apple Developer → Sign in with Apple |
| `APPLE_CLIENT_SECRET` | server | no | — | Apple OAuth client secret. Keep this value server-side. | Apple Developer → Sign in with Apple |
| `FACEBOOK_CLIENT_ID` | server | no | — | Facebook OAuth client ID. The provider is enabled only when both credentials are set. | Meta for Developers |
| `FACEBOOK_CLIENT_SECRET` | server | no | — | Facebook OAuth client secret. Keep this value server-side. | Meta for Developers |
| `GITHUB_CLIENT_ID` | server | no | — | GitHub OAuth client ID. The provider is enabled only when both credentials are set. | GitHub → Settings → Developer settings → OAuth Apps |
| `GITHUB_CLIENT_SECRET` | server | no | — | GitHub OAuth client secret. Keep this value server-side. | GitHub → Settings → Developer settings → OAuth Apps |
| `GOOGLE_CLIENT_ID` | server | no | — | Google OAuth client ID. The provider is enabled only when both credentials are set. | Google Cloud Console → Credentials |
| `GOOGLE_CLIENT_SECRET` | server | no | — | Google OAuth client secret. Keep this value server-side. | Google Cloud Console → Credentials |
| `TWITTER_CLIENT_ID` | server | no | — | X / Twitter OAuth client ID. The provider is enabled only when both credentials are set. | X Developer Portal |
| `TWITTER_CLIENT_SECRET` | server | no | — | X / Twitter OAuth client secret. Keep this value server-side. | X Developer Portal |

### Email

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `EMAIL_FROM` | server | no | — | Sender address on a domain verified with the email provider. | — |
| `EMAIL_TRANSPORT` | server | no | — | `console` prints local email, `resend` sends email, and `memory` is for tests. Production must use a real transport. | — |
| `RESEND_API_KEY` | server | no | — | Resend API key, required when `EMAIL_TRANSPORT=resend`. | Resend → API Keys |

### Observability

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `BETTER_STACK_INGESTING_HOST` | server | no | — | Ingestion host for the optional Better Stack log sink. | Better Stack → Sources |
| `BETTER_STACK_SOURCE_TOKEN` | server | no | — | Token for the optional Better Stack log sink; configure it with the ingest host. | Better Stack → Sources |
| `NEXT_PUBLIC_SENTRY_DSN` | client | no | — | Sentry project DSN. Leave empty to disable error reporting. | Sentry → Project → Client Keys |
| `NEXT_PUBLIC_SENTRY_SPOTLIGHT` | client | no | `'false'` | Sends development Sentry events to a local Spotlight sidecar. | — |
| `SENTRY_AUTH_TOKEN` | server | no | — | Build-time token for uploading source maps to Sentry. Never expose it to browsers. | Sentry → Settings → Auth Tokens |
| `SENTRY_ORG` | server | no | — | Sentry organization slug used during build-time source-map upload. | — |
| `SENTRY_PROJECT` | server | no | — | Sentry project slug used during build-time source-map upload. | — |

### Security

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `ALLOW_LOCAL_SERVICES` | server | no | `false` | CI/E2E-only override for local database and email services. Never enable in deployments. | — |
| `ARCJET_KEY` | server | no | — | Arcjet site key. Without it, the optional Arcjet protection layer is disabled. | Arcjet dashboard |
| `ARCJET_MODE` | server | no | — | `DRY_RUN` records decisions without blocking; `LIVE` enforces them. | — |
| `CSP_MODE` | server | no | `'report-only'` | Content Security Policy mode: `off`, `report-only`, or `enforce`. | — |

### Analytics

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_HOST` | client | no | `'https://eu.i.posthog.com'` | PostHog cloud region host. | — |
| `NEXT_PUBLIC_POSTHOG_KEY` | client | no | — | PostHog project key. Analytics loads only after the visitor consents. | PostHog → Project settings |

### SEO & presentation

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `LEGAL_NOINDEX` | server | no | `'true'` | Keeps legal template pages out of search results until they have been reviewed. | — |
| `NEXT_PUBLIC_ACCENT` | client | no | `'neutral'` | Theme accent preset: `neutral`, `blue`, or `green`. | — |
| `NEXT_PUBLIC_FORCE_DIR` | client | no | — | Build-time review override that forces every locale to render `ltr` or `rtl`. | — |
| `SITE_INDEXING` | server | no | `'false'` | Allows search engines to index the site when enabled for production. | — |

### Web push

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | client | no | — | Public half of the VAPID key pair, safe to include in browser code. | `pnpm exec web-push generate-vapid-keys` |
| `PUSH_ENABLED` | server | no | `false` | Enables push notifications when the VAPID key pair and subject are configured. | — |
| `VAPID_PRIVATE_KEY` | server | no | — | Private VAPID key. Server-only; never expose or commit it. | `pnpm exec web-push generate-vapid-keys` |
| `VAPID_SUBJECT` | server | no | — | Contact URI for push services, such as `mailto:ops@example.com`. | — |

### Progressive web app

| Variable | Scope | Required | Default | What it does | Where to get it |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_PWA_ENABLED` | client | no | `true` | Build-time PWA switch. Set to `false` to ship a worker that unregisters itself. | — |

<!-- env:end -->

This table is generated from `src/libs/env.ts` by `pnpm docs:env` and verified by `pnpm docs:check-env`. When adding a variable, update all three locations in `src/libs/env.ts` (`server` or `client`, `runtimeEnv`, and any related validation), add its description to `scripts/env-metadata.ts`, update `.env.example`, and regenerate the table.

The schema defaults shown above describe local/default values. Production-specific requirements and safety checks are enforced at runtime; for example, production requires `DATABASE_URL` and a real email transport.
