# New Developer Guide

This guide describes the checked-in application and tests through **Sprint 5, T07**. It is intended to get a new developer from a fresh clone to a locally running app and to show how to exercise each shipped feature.

> **Source of truth:** the code, tests, configuration and `docs/roadmap/06-project-state.md`. The tutorials in `docs/tutorial/` are useful implementation notes, but their index warns that tutorial commands were not necessarily executed. Where tutorial or README status conflicts with the checked-in implementation, this guide calls that out under [Known Issues & Pending Work](#known-issues--pending-work).

## Contents

- [Project overview](#project-overview)
- [Sprint and feature summary](#sprint-and-feature-summary)
- [Getting started](#getting-started)
- [Routes and API surface](#routes-and-api-surface)
- [Feature testing guide](#feature-testing-guide)
- [Testing commands](#testing-commands)
- [Known Issues & Pending Work](#known-issues--pending-work)
- [Useful references](#useful-references)

## Project overview

### What the application is

Nexora is a PostgreSQL-first SaaS starter built with the Next.js App Router. It provides authentication, accounts, organizations and invitations, organization-level roles, tenant-scoped projects, a platform-admin console, and a progressive web app shell. Its development and test tooling includes unit/integration tests, real-browser component tests, Playwright E2E tests, Storybook, visual-test configuration and coverage gates.

Billing and subscriptions are **not included**.

### Architecture at a glance

```text
Browser
  -> Next.js App Router page / React Server Component
  -> src/proxy.ts (locale routing + optimistic cookie redirect)
  -> page guard in src/data/ (authoritative session / membership / permission check)
  -> Server Action (Zod input + auth guard)
  -> src/data/ (data access) -> src/services/ (domain logic) -> Drizzle -> PostgreSQL
```

- Pages and layouts are Server Components by default. Client Components are used for interaction such as forms, dialogs, theme controls and PWA controls.
- `src/proxy.ts` only checks whether a session cookie exists. It is **not** authorization. Protected pages call a server-side guard, and authenticated mutations use a guard before validating their input.
- Tenant-owned data is accessed through server-only data-access helpers such as `tenantDb(organizationId)`. UI code must not query the database directly.
- Better Auth handles auth endpoints and session state. Its Next.js handler is mounted at `/api/auth/[...all]`.
- Drizzle schema files are in `src/db/schema/`; generated SQL migrations are in `drizzle/`.
- User-facing strings use next-intl message catalogs in `src/locales/en.json` and `src/locales/fr.json`.

### Technology stack

| Area | Technology |
| --- | --- |
| Web | Next.js 16 App Router, React 19, TypeScript (strict) |
| Styling and UI | Tailwind CSS 4, shadcn/ui, Base UI |
| Authentication | Better Auth, PostgreSQL adapter, magic link, social providers, passkeys, TOTP |
| Data | Drizzle ORM; PGlite locally and in tests; PostgreSQL/Neon for deployed environments |
| Validation and forms | Zod, React Hook Form |
| Localization | next-intl (`en` default, `fr` translated) |
| Unit/integration tests | Vitest; PGlite test databases |
| Component tests | Vitest browser mode with Chromium |
| E2E and visual tests | Playwright |
| Component workshop | Storybook with a11y and theme addons |
| Quality tools | Oxlint, Oxfmt, Knip, Lefthook, Commitlint |

### Folder map

| Path | Responsibility |
| --- | --- |
| `src/app/` | App Router pages, layouts, route handlers and manifest |
| `src/actions/` | Server Actions; no UI components |
| `src/components/` | Application components; `src/components/ui/` contains shadcn primitives |
| `src/data/` | Session, organization, permission and database access guards |
| `src/db/` | Drizzle client, schemas, seed and database helpers |
| `src/hooks/` | Client-side React hooks |
| `src/i18n/` | Locale routing and navigation |
| `src/libs/` | Auth, environment validation, logging, errors, PWA helpers and integrations |
| `src/locales/` | English and French message catalogs |
| `src/services/` | Domain operations, including push delivery |
| `src/templates/emails/` | React Email templates |
| `src/utils/` | Shared helpers such as actions, redirects and background work |
| `src/validations/` | Zod schemas shared by client and server |
| `src/sw/` | Service-worker source |
| `tests/` | Test factories, in-memory database utilities and integration tests |
| `e2e/` | Playwright specs, fixtures, isolated personas and visual specs |
| `scripts/` | Database, environment, E2E, Azure and other developer scripts |
| `.github/workflows/` | GitHub CI, security and visual-baseline workflows |
| `.storybook/` | Storybook configuration |
| `drizzle/` | Generated SQL migrations |
| `docs/tutorial/` | Step-by-step sprint tutorials |
| `docs/guides/` | Focused guides for auth, DB, RBAC, tenancy, testing, etc. |
| `docs/roadmap/` | Delivery plan and current project state |

## Sprint and feature summary

The status below reflects code and tests in this checkout, not just the tutorial's intended sequence. Sprint 5 T07 is the current completed task.

| Sprint | Purpose and delivered features | Main implementation locations | Dependencies and status |
| --- | --- | --- | --- |
| 0 - Foundation and tooling | Strict TypeScript, env validation, UI baseline, lint/format, hooks, commit conventions, Vitest unit/browser projects, bundle analyzer, CI and repository hygiene | `package.json`, `tsconfig.json`, `src/libs/env.ts`, `vitest.config.mts`, `oxlint.config.ts`, `lefthook.yml`, `.github/workflows/` | **Done.** Node and pnpm versions are pinned by `.nvmrc` and `packageManager`. |
| 1 - Data layer and app shell | Drizzle/PGlite database, migrations and seed, test DB, route groups, theme, shadcn components, next-intl, forms, errors, logging, Server Action wrapper, smoke tests | `src/db/`, `drizzle/`, `src/app/`, `src/i18n/`, `src/locales/`, `src/components/`, `src/validations/`, `src/libs/app-error.ts`, `src/libs/logger.ts`, `src/utils/action.ts` | **Done.** PostgreSQL semantics; local PGlite and in-memory PGlite tests. |
| 2 - Authentication core | Better Auth email/password, verification, reset, session guards, profile/security pages, account and session operations, email transports and auth rate limits | `src/libs/auth.ts`, `src/data/session.ts`, `src/actions/account.ts`, `src/app/[locale]/(auth)/`, `src/app/[locale]/(app)/dashboard/account/`, `src/libs/email/`, `src/templates/emails/` | **Done.** Requires `BETTER_AUTH_SECRET`; local email uses console capture. |
| 2.3 - Azure DevOps | Setup/backlog/sync scripts and Azure DevOps documentation | `scripts/azure-devops-setup.mjs`, `scripts/azure-devops-backlog.mjs`, `scripts/azure-boards-sync-check.mjs`, `scripts/azure-devops-backlog.json`, `docs/guides/azure-devops.md` | **Needs Verification.** Azure resources, PAT permissions and any hosted pipelines are external and cannot be established from this clone. |
| 2.6 - PWA | Manifest, service worker, offline fallback, install/status UI, cache policy and optional web push | `src/app/manifest.ts`, `src/sw/`, `src/libs/pwa/`, `src/components/pwa/`, `src/actions/push.ts`, `src/services/push.ts`, `e2e/pwa.spec.ts` | Core PWA is present. Web push is off by default and needs VAPID keys. Advanced offline work (S2.6-T08) is explicitly deferred. |
| 3 - Advanced authentication | Magic links, provider registry, Google/GitHub OAuth support, config-ready Facebook/X/Apple, account linking, passkeys, TOTP/backup codes, optional email OTP and security UI | `src/libs/auth.ts`, `src/libs/auth-providers.ts`, `src/libs/auth-magic-link.ts`, `src/libs/auth-passkey.ts`, `src/app/[locale]/(auth)/`, `src/app/[locale]/(app)/dashboard/account/security/`, `e2e/auth-advanced.spec.ts` | Feature code is present. Live OAuth requires credentials. Facebook/X/Apple are not E2E-tested. Check the known `PASSKEY_RP_ID` mapping issue below. |
| 4 - Tenancy, RBAC and admin | Personal workspaces, organization creation/switching, invitations, owner/admin/member permissions, tenant-scoped projects, settings, platform admin, impersonation and append-only audit log | `src/db/schema/org.ts`, `src/db/schema/project.ts`, `src/db/schema/audit.ts`, `src/data/`, `src/libs/permissions.ts`, `src/libs/org-members.ts`, `src/actions/`, `src/app/[locale]/(app)/dashboard/`, `src/app/[locale]/(admin)/` | **Done** per `docs/roadmap/06-project-state.md`. Isolation is application-level via `tenantDb`; database RLS is deferred as TD-02. |
| 5 - Quality and testing maturity | Storybook/stories, reusable factories and test world, isolated E2E stack/personas, visual matrix and Linux baseline workflow, coverage summary and thresholds, Codecov config | `.storybook/`, `src/**/*.stories.tsx`, `tests/factories/`, `tests/utils/`, `e2e/`, `playwright.visual.config.ts`, `.github/workflows/visual-update.yml`, `vitest.config.mts`, `codecov.yml` | **T01-T07 done.** Initial official visual baselines have not been generated. Codecov upload is planned in T08, not yet wired into CI. |

### Sprint 5 task status

| Task | Delivered scope | Status |
| --- | --- | --- |
| T01 | Storybook configuration and component workshop | Present |
| T02 | Stories for core components | Present under `src/components/**/*.stories.tsx` |
| T03 | User/org/member/project factories and standard test world | Present under `tests/factories/` and `tests/utils/` |
| T04 | Isolated E2E app/database and owner/admin/member/platform-admin personas | Present in `playwright.config.ts`, `e2e/global-setup.ts`, `e2e/fixtures.ts` |
| T05 | 64-case locale/theme/viewport visual matrix | Present in `e2e/visual/` |
| T06 | Linux baseline-update workflow and local commit guard | Workflow and guard are present; first official run is still pending |
| T07 | Coverage include/exclude rules, thresholds, summary script and Codecov config | Present; measured baseline is documented below |
| T08-T13 | Parallel CI/one required check, CI visual job, i18n gate, expanded authz/security regression tests and coverage gap closure | **Pending**; see the tutorial sections after T07 |

**Measured T07 baseline:** 52.56% lines, 53.03% functions, 52.48% statements and 54.29% branches. Current global floors are 50/51/50/52 respectively. `src/data/**` measured 65.85% lines (floor 63); `src/libs/**` measured 82.71% (floor 80). These are a starting ratchet, not a product-quality target. Sprint 5 T13 is planned to raise them.

## Getting started

### Prerequisites

- Node.js 22 or newer.
- pnpm 10 or newer; the repository pins pnpm in `package.json`.
- Git and a terminal. On Windows, the README recommends Git Bash or WSL; commands below use pnpm and are otherwise platform-neutral where possible.
- Chromium for browser-mode and Playwright tests. Install it with `pnpm exec playwright install chromium` if it is not already present.

### Clone, install and prepare environment

```bash
git clone https://github.com/hamdiRH/saas-boilerplate.git
cd saas-boilerplate
pnpm install
```

Create `.env.local` from `.env.example`, then generate the local auth secret:

```powershell
# Windows PowerShell, only if .env.local does not already exist:
Copy-Item .env.example .env.local
pnpm setup:env
```

```bash
# macOS/Linux/Git Bash, only if .env.local does not already exist:
cp .env.example .env.local
pnpm setup:env
```

`pnpm setup:env` creates or appends a random `BETTER_AUTH_SECRET`; by itself it does not populate all required public app settings. Keep `.env.local` untracked and never put a real secret in source control. At minimum, local settings should include:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=Nexora
BETTER_AUTH_SECRET=<generated by pnpm setup:env>
DATABASE_URL=
```

Leave `DATABASE_URL` empty for the default local PGlite server. The remaining defaults and optional auth/PWA settings are documented in [`.env.example`](.env.example) and validated in [`src/libs/env.ts`](src/libs/env.ts).

#### Environment settings by feature

| Variables | Use |
| --- | --- |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`, `BETTER_AUTH_SECRET` | Required for local auth and generated links. Keep the secret private. |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DB_DATA_DIR`, `DB_SERVER_PORT` | Leave DB URLs empty for local PGlite; production runtime uses a pooled PostgreSQL URL and migrations use a direct URL. |
| `EMAIL_TRANSPORT`, `EMAIL_FROM`, `RESEND_API_KEY` | Local default is console capture; production email needs a verified sender and Resend key. Supported transports are console, resend and memory. |
| `AUTH_RATE_LIMIT`, `AUTH_IP_HEADER` | Rate limiting is on by default and keyed using the trusted proxy header. Turn it off only for local debugging. |
| `AUTH_MAGIC_LINK_ENABLED`, `AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK` | Enable/disable magic links and creation of new users through magic-link sign-in. |
| `GOOGLE_*`, `GITHUB_*`, `FACEBOOK_*`, `TWITTER_*`, `APPLE_*` client ID/secret pairs | Optional OAuth providers; both values in a pair are required. |
| `PASSKEY_RP_ID`, `PASSKEY_RP_NAME`, `TOTP_ISSUER`, `AUTH_EMAIL_OTP_ENABLED` | Passkey relying-party settings, authenticator display name and optional email OTP. See the RP ID issue below. |
| `AUTO_CREATE_PERSONAL_ORG`, `ORG_CREATION_LIMIT_PER_USER`, `INVITATION_EXPIRES_DAYS` | Personal workspace creation, organization limit and invitation lifetime. Defaults: true, 5 and 7 days. |
| `ADMIN_EMAILS`, `ADMIN_REQUIRE_MFA` | Addresses eligible for local admin grant and optional admin MFA requirement. |
| `NEXT_PUBLIC_PWA_ENABLED`, `PUSH_ENABLED`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | PWA and web-push configuration. Push is off by default; private VAPID key is server-only. |
| `ALLOW_LOCAL_SERVICES` | CI/E2E-only escape hatch for embedded DB/console email in production builds. Never enable on a real deployment. |

### Start the local database and app

Terminal 1:

```bash
pnpm dev
```

`pnpm dev` starts the embedded PGlite server on port 5433 and Next.js on port 3000.

Terminal 2, once the database server is listening:

```bash
pnpm db:migrate
pnpm db:seed
```

Open `http://localhost:3000`. The default English locale has no URL prefix; French routes start with `/fr`.

The local email transport prints auth links in the terminal and stores captured email data under `.emails/`. Open the corresponding link from the terminal when testing verification, password reset, invitation or magic-link flows. No external email account is needed locally.

### Seed accounts

`pnpm db:seed` is idempotent and only permits local database URLs. The local demo password for these accounts is `Demo-Password-123`:

| Account                | Local role/data                                   |
| ---------------------- | ------------------------------------------------- |
| `demo@example.com`     | Owner of `demo`; seeded projects                  |
| `teammate@example.com` | Member of `demo`                                  |
| `other@example.com`    | Owner of `other-co`; separate tenant and projects |
| `admin@example.com`    | Platform admin                                    |

These are public demo credentials. Use them only with a local database, never on a deployed environment.

### Resetting data

- `pnpm db:reset` resets and seeds the **local development database**. It is destructive to local data; do not point it at a shared/production database.
- `pnpm e2e:reset` removes only the isolated E2E database and saved persona state under `e2e/.auth/`. It preserves `.emails/`.
- `pnpm db:cleanup` removes expired auth sessions, verification records and stale rate-limit rows.

## Routes and API surface

The locale is omitted for English and prefixed with `/fr` for French. Route groups in parentheses are filesystem organization and do not appear in the URL.

| Route | Purpose / access |
| --- | --- |
| `/` | Marketing/home page |
| `/contact` | Contact form |
| `/sign-up`, `/sign-in` | Account creation and sign-in |
| `/verify-email` | Verification result/continuation |
| `/forgot-password`, `/reset-password` | Password recovery |
| `/two-factor` | Second-factor challenge |
| `/accept-invitation/[invitationId]` | Accept an organization invitation |
| `/dashboard` | Authenticated dashboard/organization entry |
| `/dashboard/new-organization` | Create or select an organization |
| `/dashboard/[orgSlug]` | Organization overview |
| `/dashboard/[orgSlug]/projects` | Tenant project list |
| `/dashboard/[orgSlug]/projects/[projectId]` | Project detail/edit |
| `/dashboard/[orgSlug]/members` | Members, invitations and role management |
| `/dashboard/[orgSlug]/settings` | Organization settings and deletion |
| `/dashboard/account/profile` | User profile/account details |
| `/dashboard/account/security` | Password, sessions, MFA, passkeys and connected accounts |
| `/dashboard/account/pwa` | PWA installation/status |
| `/dashboard/account/notifications` | Optional web-push subscription and test notification |
| `/admin`, `/admin/users`, `/admin/users/[userId]` | Platform-admin console and user management |
| `/api/auth/[...all]` | Better Auth API handler |
| `/manifest.webmanifest`, `/sw.js` | PWA manifest and service worker in the production build |
| `POST /api/auth/sign-in/email` | Better Auth email/password sign-in; also used by the rate-limit E2E test |
| `/api/auth/organization/invite-member`, `/api/auth/organization/accept-invitation`, `/api/auth/organization/update-member-role` | Better Auth organization operations used by the app and E2E setup |
| `/api/auth/callback/<provider>` | OAuth callback for a configured provider |

Only the Better Auth catch-all route handler is currently present under `src/app/**/route.ts`. The README mentions `/api/health`, but no such handler was found in the application source; see [Known Issues & Pending Work](#known-issues--pending-work).

## Feature testing guide

### 1. Repository foundation and quality gates

**Purpose:** catch type, lint, formatting, unused-code, environment and database-schema problems before merging.

**Steps**

1. Install with `pnpm install`.
2. Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm knip`, `pnpm check:env`, `pnpm check:agents` and `pnpm db:check`.
3. Run `pnpm check` for the repository's complete standard suite.
4. For bundle analysis, run `pnpm analyze` and inspect the generated report.
5. Make a temporary local formatting/type error and confirm the corresponding command fails; remove the temporary change without committing it.

**Expected:** all checks pass on a clean checkout. Lefthook runs lint-staged and the visual baseline guard before commits, Commitlint validates commit messages, and pre-push runs typecheck plus changed tests.

**Failure/edge cases:** missing `.env.local`/required public app settings can fail env validation; stale generated migrations fail `pnpm db:check`; formatting and commit hooks are expected to block a commit rather than silently fix unrelated files.

**Locations:** `package.json`, `lefthook.yml`, `commitlint.config.mjs`, `vitest.config.mts`, `.github/workflows/ci.yml`, `.github/workflows/security.yml`.

### 2. Database, migrations and local seed

**Purpose:** verify the PostgreSQL schema and local seed before exercising app features.

**Setup:** complete [Getting started](#getting-started); run `pnpm dev` so PGlite listens on port 5433.

**Steps**

1. Run `pnpm db:check`.
2. Run `pnpm db:migrate`, then `pnpm db:seed`.
3. Sign in as `demo@example.com` with the local demo password and verify the `demo` organization and seeded projects are visible.
4. Sign in as `other@example.com`; verify its organization and project list differ.
5. To test isolation without the UI, run `pnpm test` or `pnpm test:coverage`.

**Expected:** migrations apply cleanly; repeated seeding does not duplicate demo users, memberships or projects. `tenantDb` lists only the selected organization.

**Failure/edge cases:** do not run seed/reset against a non-local database. A second process holding the single PGlite connection can cause connection failures; stop an idle Studio or script before retrying. Use `pnpm db:reset` only when intentionally discarding local data.

**Locations/tests:** `src/db/schema/`, `drizzle/`, `src/db/seed.ts`, `tests/utils/test-db.ts`, `tests/integration/tenancy.test.ts`, `src/data/tenant-db.test.ts`, `src/data/tenant-boundary.test.ts`.

### 3. Marketing shell, locale, theme, not-found and contact form

**Routes/components:** `/`, `/contact`, `/fr/`, `/fr/contact`; language and theme controls in `src/components/layout/`; messages in `src/locales/`.

**Steps**

1. Open `/` and confirm the home page title and main heading render.
2. On `/contact`, switch to French. Confirm the URL becomes `/fr/contact`, the page language is French, and the translated heading is shown.
3. Switch the theme to dark, reload, and confirm the choice persists.
4. Open an unknown route in English and French; confirm the localized not-found page.
5. Submit the contact form empty and confirm name/email validation. Then submit valid data and inspect the local email output.

**Expected:** navigation preserves the current page when changing locale; forms show translated validation feedback; the theme survives reload; missing routes render localized 404 UI.

**Failure/edge cases:** malformed email and too-short name should be rejected; missing translation keys or locale mismatch should be caught by types/tests. The live contact-email destination/transport is configuration dependent.

**Automated tests:** `e2e/smoke.spec.ts`, browser tests under `src/components/forms/` and `src/components/layout/`.

### 4. Email/password authentication and recovery

**Required config:** `BETTER_AUTH_SECRET` (at least 32 characters), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`; local console email transport is sufficient. Passwords must satisfy the current minimum (12 characters).

**Routes:** `/sign-up`, `/verify-email`, `/sign-in`, `/forgot-password`, `/reset-password`, `/dashboard`; API under `/api/auth/*`.

**Steps**

1. Sign out, visit `/sign-up`, and create a unique local email with a 12+ character password.
2. Follow the verification link printed in the dev terminal or found in `.emails/`.
3. Confirm the verified user reaches their dashboard/personal workspace.
4. Sign out from the account menu; sign in again with the same account.
5. Use `/forgot-password`, follow the reset link and set a new password. Confirm the old password no longer works and the new password does.
6. Visit `/dashboard/account/security` and inspect/revoke sessions; test in two browser contexts if checking remote session revocation.

**Expected:** unverified users cannot complete password sign-in; reset revokes existing sessions; auth errors are generic and do not reveal whether an account exists.

**Failure/edge cases to test:** wrong password; expired/reused verification or reset link; unverified account; mismatched confirmation; rate limit; `callbackUrl` pointing to an external host (it must be ignored); replay of a consumed token.

**Automated tests:** `e2e/auth.spec.ts`, `tests/integration/auth.test.ts`, `tests/integration/account.test.ts`, `src/data/session.test.ts`.

### 5. Profile, email, password and account lifecycle

**Routes:** `/dashboard/account/profile` and `/dashboard/account/security`.

**Steps**

1. Sign in with a seeded or newly verified account.
2. Update the profile name and save; reload and confirm it persists.
3. Change the password, then confirm the old password fails and the new password works.
4. Request an email change and follow the confirmation link sent to the new address.
5. Open a second session, revoke it from the security page, and confirm it is rejected on its next request.
6. Exercise account deletion only with a disposable test account. A sole-member organization is deleted with the user; if other members remain and there is no other owner, transfer ownership first.

**Expected:** sensitive actions require recent authentication where configured; sole-member organizations are cleaned up with account deletion, while a multi-member organization cannot be left without an owner.

**Failure/edge cases:** invalid current password, invalid/duplicate new email, stale confirmation link, revoked session and deleting an owner without a successor while other members remain. Change-email and full account deletion do not have a dedicated browser E2E flow in the current suite; manual verification is still useful.

**Locations/tests:** `src/actions/account.ts`, `src/app/[locale]/(app)/dashboard/account/`, `tests/integration/account.test.ts`, `src/actions/account.test.ts`.

### 6. Magic-link sign-in

**Config:** `AUTH_MAGIC_LINK_ENABLED=true` and `AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK=true` by default; local email capture works without an external provider.

**Steps**

1. Visit `/sign-in`, choose the email-link option, enter a new or known address and request a link.
2. Follow the link from the terminal or `.emails/`.
3. Try opening the same link in another browser context.
4. If testing enumeration protection, request a link for an unknown address with `AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK=false`; compare the UI response with a known address.

**Expected:** a valid link signs the user in once; the link expires after the configured short lifetime and cannot be replayed. Unknown-account responses remain non-enumerating.

**Routes/tests:** `/sign-in`, `/dashboard`, `/api/auth/*`; `src/libs/auth-magic-link.ts`, `tests/integration/magic-link.test.ts`, `e2e/auth-advanced.spec.ts`.

### 7. Social sign-in and linked accounts

**Config:** each provider is offered only when both its `*_CLIENT_ID` and `*_CLIENT_SECRET` are set. Use separate local OAuth apps; never reuse production secrets. Run `pnpm auth:redirect-uris http://localhost:3000` to print callback URLs.

**Steps**

1. Configure a test Google or GitHub app and its exact callback URL (`http://localhost:3000/api/auth/callback/<provider>` for local dev).
2. Restart the app and confirm only fully configured providers appear on `/sign-in`.
3. Sign in with the provider and check that a verified account is created/reused.
4. Under account security, connect/disconnect a provider. Confirm the last sign-in method cannot be removed.
5. Cancel at the provider or use an invalid callback to inspect the generic error path.

**Expected:** correct callback URI and state parameter; provider error returns to a readable sign-in error; same verified email links to the existing user under the configured policy.

**Edge cases:** configure only one half of a provider pair and ensure the button is hidden; private/no-email provider profiles; account-linking conflicts; cancellation; disconnecting the final auth method.

**Status:** Google/GitHub are documented as manually tested; the E2E suite uses a dummy GitHub configuration only to verify the redirect and does not complete live OAuth. Facebook, X/Twitter and Apple are config-ready but not E2E-tested. Live provider credentials and callback registration are **Needs Verification**.

**Locations/tests:** `src/libs/auth-providers.ts`, `src/libs/auth-linking.ts`, `docs/guides/social-auth.md`, `e2e/auth-advanced.spec.ts`.

### 8. Passkeys

**Config:** passkeys require a secure browser context (localhost is allowed), and the relying-party ID must match the app hostname. `PASSKEY_RP_NAME` is optional.

**Steps**

1. Use Chromium and create a disposable verified account.
2. Open `/dashboard/account/security` and add a passkey (the E2E suite uses a virtual authenticator).
3. Sign out, return to `/sign-in`, and sign in with the passkey.
4. Delete the passkey from the security page and confirm it is removed.
5. Test cancellation, duplicate registration and a missing/unsupported authenticator.

**Expected:** registration, sign-in and deletion work; unsupported or failed ceremonies return a safe error and do not create an authenticated session.

**Routes/tests:** `/sign-in`, `/dashboard/account/security`, `/api/auth/*`, `src/libs/auth-passkey.ts`, `src/libs/auth-passkey.test.ts`, `e2e/helpers/webauthn.ts`, `e2e/auth-advanced.spec.ts`.

**Known config issue:** `src/libs/env.ts` maps `PASSKEY_RP_ID` from the misspelled `PASSEKEY_RP_ID` process variable. The default derived hostname still works, but an explicit `PASSKEY_RP_ID` override is **Needs Verification** until that mapping is corrected.

### 9. Two-factor authentication (TOTP, backup codes and optional email OTP)

**Config:** TOTP is available without an external service. `TOTP_ISSUER` changes the name shown by authenticator apps. `AUTH_EMAIL_OTP_ENABLED=false` by default; email OTP is an optional fallback.

**Steps**

1. Sign in and open `/dashboard/account/security`.
2. Enable authenticator-based two-factor authentication and scan/enter the secret in a local authenticator.
3. Save the one-time backup codes securely for the test.
4. Sign out/in; verify the password alone stops at `/two-factor`.
5. Submit an invalid code, then a valid TOTP.
6. Sign in again using one backup code; try that same code a second time.
7. If testing email OTP, enable the flag and use the local captured email.

**Expected:** a second factor is required after password; invalid codes are rejected; each backup code works once; protected pages remain inaccessible before challenge completion.

**Routes/tests:** `/two-factor`, `/dashboard/account/security`, `src/libs/auth.ts`, `tests/integration/two-factor.test.ts`, `e2e/helpers/totp.ts`, `e2e/auth-advanced.spec.ts`.

### 10. Progressive web app and web push

**PWA config:** `NEXT_PUBLIC_PWA_ENABLED=true` by default. The service worker is registered by the production build; development mode alone does not prove production PWA behavior.

**PWA verification**

1. Run `pnpm exec cross-env PWA_E2E=1 pnpm e2e` locally, or run E2E with `CI=1`.
2. Confirm `/manifest.webmanifest`, its PNG icons and `/sw.js` return successfully.
3. Allow the worker to control a page; simulate offline navigation and confirm the offline page appears.
4. Sign in and inspect Cache Storage. Confirm API, RSC and protected dashboard responses are not cached.
5. Sign out, go offline and try a protected route; private content must not be replayed.

**Push verification**

1. Generate a test VAPID pair with `pnpm exec web-push generate-vapid-keys`.
2. Configure `PUSH_ENABLED=true`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and a valid `VAPID_SUBJECT` in local `.env.local`; never commit the private key.
3. Build and start the app, sign in, open `/dashboard/account/notifications`, enable browser notifications and click the fixed test-notification control.
4. Disable the subscription and confirm the UI returns to the unsubscribed state.

**Expected:** missing VAPID values fail environment validation when push is enabled; the server checks auth and the feature flag; subscription input is validated; the test message is fixed rather than user-supplied. Real delivery depends on browser permission and the push service and is **Needs Verification** on each developer's device.

**Edge cases:** unsupported browser, denied permission, iOS without installing the PWA, missing public key, expired/invalid subscription, push disabled while unsubscribing, and sign-out while offline.

**Locations/tests:** `/dashboard/account/pwa`, `/dashboard/account/notifications`, `src/components/pwa/`, `src/libs/pwa/`, `src/actions/push.ts`, `src/services/push.ts`, `src/libs/pwa/*.test.ts`, `src/services/push.test.ts`, `e2e/pwa.spec.ts`.

> The four PWA Playwright tests are skipped locally unless `PWA_E2E=1`; CI enables them because it runs against a production build.

### 11. Organizations, invitations, roles and membership

**Seed/setup:** use `demo@example.com` as owner of `demo` and `teammate@example.com` as its member, or create fresh users. Invitations are delivered to local `.emails/`; use a unique address when testing a new invite.

**Steps**

1. Sign in as an owner. Use the organization switcher to create a second organization and switch between it and the personal workspace.
2. Open `/dashboard/<slug>/members`, invite a fresh address, and follow the captured invitation link as that user.
3. Change a regular member to admin and verify the new permissions; change back to member.
4. Try member-only, admin-only and owner-only actions using the matching seeded users.
5. As the sole owner, try to leave; verify it is blocked. Transfer ownership first if testing a valid departure.
6. Re-invite an address with a pending invitation and confirm the prior invitation is no longer accepted.

**Expected:** personal workspace is created when `AUTO_CREATE_PERSONAL_ORG=true`; the organization limit defaults to five; invitation expiry defaults to seven days; at least one owner must remain. Organization roles are separate from the platform-admin role.

**Failure/edge cases:** invalid email, duplicate or expired invitation, cancelled invitation, unauthenticated accept, invitee not signed in, member attempts to invite/change roles, admin attempts to manage an owner/admin, owner attempts to leave as last owner.

**Routes/tests:** `/dashboard/new-organization`, `/dashboard/<slug>/members`, `/accept-invitation/<id>`, `src/libs/permissions.ts`, `src/libs/org-members.ts`, `src/actions/organization.ts`, `tests/integration/invitations.test.ts`, `tests/integration/tenancy.test.ts`, `e2e/tenancy.spec.ts`, `e2e/members.spec.ts`, `e2e/rbac-ui.spec.ts`.

### 12. Projects and tenant isolation

**Steps**

1. Sign in as `demo@example.com`; open `/dashboard/demo/projects`.
2. Create a project, edit its name/description/status, search for it, then delete it.
3. Sign in as `other@example.com`; confirm it sees only projects in `other-co`.
4. While signed in as one tenant, manually replace the organization slug or project ID in the URL with a value from the other tenant.
5. Exercise list/search/get/update/delete isolation through the integration suite.

**Expected:** normal CRUD/search stays inside one organization; a foreign-tenant project and an unknown project ID both behave as not found; a forged organization ID in create input cannot change the repository tenant.

**Failure/edge cases:** member may edit but cannot delete; empty search/results; archived project; missing ID; guessed foreign project ID; invalid status/name. Tenant tests also assert that failed foreign updates/deletes change nothing.

**Routes/tests:** `/dashboard/<slug>/projects`, `/dashboard/<slug>/projects/<projectId>`, `src/data/tenant-db.ts`, `src/data/tenant-db.test.ts`, `tests/integration/tenancy.test.ts`, `e2e/projects.spec.ts`, `e2e/tenancy.spec.ts`.

### 13. Organization settings and deletion

**Steps**

1. Sign in as an organization owner and open `/dashboard/<slug>/settings`.
2. Rename the organization and change its URL slug; save and verify the route uses the new slug.
3. Start deletion. Confirm the destructive action is disabled until the exact organization name is typed, then complete deletion using a disposable organization.
4. Repeat as admin/member and confirm the page or mutation is denied.

**Expected:** only an owner can delete; typed-name confirmation is required; owner/member invariants are preserved; after deletion the user is directed to organization creation.

**Edge cases:** incorrect confirmation text, recent-auth requirement, member/admin access, organization with other members, stale slug/bookmark.

**Tests:** `e2e/organization-settings.spec.ts`, `e2e/rbac-ui.spec.ts`, `src/actions/organization.test.ts`.

### 14. Platform admin, banning, impersonation and audit

**Setup:** `admin@example.com` is seeded as platform admin. To grant another verified local user, configure `ADMIN_EMAILS` and run `pnpm admin:grant` against the local DB.

**Steps**

1. Sign in as a platform admin; open `/admin/users`.
2. Search for a disposable user and open the detail page.
3. Ban the user with a reason; confirm the target session is revoked. Unban and sign in as the target again.
4. Impersonate the target, confirm the persistent banner, then stop impersonating.
5. Check the audit log records ban, unban, impersonation start and stop.
6. Sign in as a non-admin organization owner and try `/admin/users`; it must not disclose the admin page.

**Expected:** platform-admin role is independent of organization ownership; admin mutations are audited; impersonation lasts at most one hour and sensitive operations blocked during impersonation remain blocked.

**Edge cases:** non-admin direct URL, expired impersonation, blocked mutation while impersonating, banned user session, missing/unverified email in `ADMIN_EMAILS`. Admin MFA enforcement is off by default (`ADMIN_REQUIRE_MFA=false`); verify before enabling it.

**Routes/tests:** `/admin`, `/admin/users`, `/admin/users/[userId]`, `src/data/admin.ts`, `src/actions/admin.ts`, `src/data/audit.ts`, `src/db/schema/audit.ts`, `tests/integration/impersonation.test.ts`, `tests/integration/audit.test.ts`, `e2e/admin.spec.ts`.

### 15. Storybook and component/browser tests

**Steps**

1. Run `pnpm storybook` and open `http://localhost:6006`.
2. Browse stories under button, forms, auth, account, organization and layout component folders; toggle locale/theme globals and inspect a11y addon findings.
3. Run `pnpm test:browser` for real Chromium component tests; use `pnpm test` for unit and in-memory integration tests.
4. Run `pnpm build-storybook` to verify the static Storybook build.

**Expected:** stories render with the configured auth/action stubs; browser tests run in headless Chromium. Storybook is a component workshop, not a production route.

**Failure/edge cases:** missing translations, inaccessible labels/keyboard behavior, unexpected component state, missing browser installation.

**Locations:** `.storybook/main.ts`, `.storybook/preview.tsx`, `src/components/**/*.stories.tsx`, `src/components/**/*.test.tsx`.

### 16. E2E personas and isolated test stack

**Steps**

1. Install Chromium if needed: `pnpm exec playwright install chromium`.
2. Run `pnpm e2e:reset` if you want to remove prior E2E data/personas.
3. Run `pnpm e2e`. By default Playwright starts an isolated PGlite DB on port 5434 and a production app on port 3100; it creates owner, org-admin, member and platform-admin sessions automatically.
4. For a development web server instead of a production build, use `pnpm exec cross-env E2E_DEV=1 pnpm e2e`.
5. To enable the PWA specs locally, use `pnpm exec cross-env PWA_E2E=1 pnpm e2e`.
6. To exercise CI behavior and the full set of PWA E2E specs, use `pnpm exec cross-env CI=1 pnpm e2e`.

**Expected:** tests do not use the development database or seeded demo users; the E2E world is generated through app APIs and stored under ignored `e2e/.auth/`.

**Failure/edge cases:** close services that already occupy ports 5434/3100; the PGlite socket serializes connections, so E2E uses one worker; remove stale E2E state with `pnpm e2e:reset`. `.emails/` is deliberately retained.

**Locations:** `playwright.config.ts`, `e2e/global-setup.ts`, `e2e/fixtures.ts`, `e2e/helpers/`, `e2e/*.spec.ts`.

### 17. Visual regression and baselines

**Coverage:** 64 screenshots: six public pages and two authenticated pages, each across English/French, light/dark and desktop/mobile.

**Steps**

1. Run `pnpm e2e:visual` to compare against checked-in baselines.
2. Review mismatch/diff artifacts rather than accepting a change automatically.
3. For an intentional change, use the `update-snapshots` PR label or authorized workflow dispatch in `.github/workflows/visual-update.yml`.
4. Review the generated Linux PNGs in the pull request before merging.

**Expected:** unchanged pages match; a real layout/theme/locale difference produces a failure with a screenshot diff. Baselines must be produced on Linux CI, not committed from a developer's OS.

**Current limitation:** no baseline PNGs are checked in at this snapshot and the update workflow has not yet had its first authorized run. Therefore `pnpm e2e:visual` may fail due to missing baselines until the workflow is available on the default branch and generates them. This is **Needs Verification** after that run.

**Locations/tests:** `playwright.visual.config.ts`, `e2e/visual/pages.visual.ts`, `e2e/visual/helpers.ts`, `.github/workflows/visual-update.yml`, `lefthook.yml`, `scripts/check-visual-baselines.mjs`, `docs/guides/visual-testing.md`.

### 18. Coverage and Codecov

**Steps**

1. Run `pnpm test:coverage`; this runs unit and browser projects and enforces global plus `src/data/**` and `src/libs/**` thresholds.
2. Run `pnpm coverage:summary` to print line coverage by source folder.
3. Open `coverage/index.html` for a file-level report. `coverage/` is git-ignored.
4. Change a threshold temporarily to an impossible value and confirm the command fails; revert the experiment immediately.
5. Review `codecov.yml` for project target and pull-request patch settings.

**Expected:** current measured coverage is recorded under [`docs/roadmap/06-project-state.md`](docs/roadmap/06-project-state.md); reports include text summary, LCOV, HTML and JSON summary.

**Failure/edge cases:** run coverage after changing tests; a decreased folder-specific percentage can fail even when the global threshold passes. The upload action is not yet in the CI workflow; a Codecov account/token is not needed for local coverage.

**Locations/tests:** `vitest.config.mts`, `scripts/coverage-summary.mjs`, `tests/coverage-summary.test.ts`, `codecov.yml`, `README.md`.

### 19. Azure DevOps tooling (external infrastructure)

This is developer/repository tooling, not an application runtime feature.

**Steps:** inspect `docs/guides/azure-devops.md` first. The interactive setup script is `pnpm azure:setup`; backlog and sync helpers are `pnpm azure:backlog` and `pnpm azure:sync`. The setup uses Azure CLI and an Azure DevOps PAT; it can create/update remote work items and resources.

**Expected:** scripts are present in the repository. Do not run setup against a shared organization without authorization. The current clone does not contain Azure pipeline YAML or prove which external boards, variable groups or pipelines exist.

**Status:** external provisioning and pipeline behavior are **Needs Verification**. The roadmap index and Azure guide disagree about completion; see below.

## Testing commands

| Command | What it verifies |
| --- | --- |
| `pnpm check` | Standard gate: typecheck, lint, format, Knip, env/agent checks, Drizzle check, unit and browser tests |
| `pnpm typecheck` | Main TypeScript project and service-worker TypeScript project |
| `pnpm lint` / `pnpm lint:fix` | Oxlint checks / fixes |
| `pnpm format:check` / `pnpm format` | Oxfmt check / format |
| `pnpm knip` | Unused files, exports and dependencies |
| `pnpm check:env` | Forbids `process.env` reads outside `src/libs/env.ts` |
| `pnpm db:check` | Drizzle migration consistency |
| `pnpm test` | Vitest unit and integration project |
| `pnpm test:browser` | Vitest browser-mode component tests in Chromium |
| `pnpm test:all` | All Vitest projects |
| `pnpm test:coverage` | All Vitest projects with coverage output and thresholds |
| `pnpm coverage:summary` | Folder summary from the most recent coverage JSON |
| `pnpm e2e` | Playwright end-to-end flows using the isolated E2E stack |
| `pnpm e2e:reset` | Clears isolated E2E DB/persona files |
| `pnpm e2e:visual` | Visual screenshot comparisons; needs baselines |
| `pnpm e2e:visual:update` | Generates screenshots; use the authorized Linux workflow for official baselines |
| `pnpm storybook` / `pnpm build-storybook` | Interactive/static Storybook |
| `pnpm build` / `pnpm start` | Production build / standalone server |
| `pnpm analyze` | Production bundle analysis |
| `pnpm dev` / `pnpm dev:web` | Embedded PGlite + Next dev / Next only |
| `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:reset`, `pnpm db:cleanup` | Local database lifecycle |

`pnpm check` does **not** include E2E, production build, Storybook build, visual comparison or coverage. Run those separately when the change affects them. A successful current T07 verification recorded 368 unit tests and 50 browser tests; a coverage run recorded 418 tests.

## Known Issues & Pending Work

Items marked **Needs Verification** require checking the relevant external service or re-running the indicated flow. This guide does not claim remote credentials, GitHub secrets or service dashboards are configured.

| Item | Current finding | Follow-up |
| --- | --- | --- |
| README status paragraph | `README.md` still says only Sprints 0-2 are done and describes organizations, passkeys, Storybook and visual tests as unbuilt, although source/tests contain these features. | Update the status text in a separate docs task; use `06-project-state.md` plus source/tests meanwhile. |
| Roadmap index | `docs/roadmap/README.md` labels S2.3, S2.6, S3 and S5 as Planned; some corresponding code is already present. | Reconcile roadmap statuses with the implementation and external provisioning. |
| Health endpoint | README and tutorial plans mention `/api/health`; no health route exists under `src/app/` in this checkout. | Do not test this as a shipped endpoint. Health-check work remains pending; route availability is **Needs Verification** after implementation. |
| Passkey RP ID env | `src/libs/env.ts` maps `PASSKEY_RP_ID` from `PASSEKEY_RP_ID` (misspelled). | Correct the mapping and add a regression test before relying on an explicit RP ID override. |
| PWA guide | `src/libs/env.ts` references `docs/guides/pwa.md`, but that guide file is absent. | Add/restore the PWA setup guide; use Sprint 2.6 tutorial and source/tests in the meantime. |
| Visual baselines | Visual config and updater exist, but this checkout contains no baseline PNGs; the first official workflow run is pending. | Make the workflow available on the default branch, run it with authorization, review Linux images, then re-run comparisons. **Needs Verification.** |
| Codecov | `codecov.yml` and README badge exist; the current CI workflow has no upload action. The `CODECOV_TOKEN` secret and Codecov repo enablement cannot be checked from source. | T08 owns the CI upload step. Account/repository/secret status is **Needs Verification**. |
| Azure DevOps | Helper scripts/docs exist, but remote boards, variables and pipelines are external; the docs disagree on status. | Confirm with the Azure project owner before running setup or claiming pipeline coverage. **Needs Verification.** |
| Social providers | Google/GitHub are documented as manually tested; Facebook, X and Apple are configuration-ready and not E2E-tested. | Configure test OAuth apps and verify callbacks/account linking; do not use production secrets locally. |
| Email OTP | `AUTH_EMAIL_OTP_ENABLED` defaults to false. | Enable only in a test environment and verify delivery/expiry before depending on it. |
| Tenant RLS | Tenant access is scoped in application code through `tenantDb`; PostgreSQL RLS was evaluated and deferred as TD-02. | Do not assume database-level RLS is enabled. |
| Account linking coverage | Facebook/X/Apple linking and takeover scenarios are not E2E-tested (TD-07). | Add provider-specific tests when credentials/test accounts are available. |
| Admin trusted device | Admin trust-device behavior remains enabled (TD-12). | Revisit the product/security decision before changing admin MFA policy. |
| Sprint 5 remaining | T08-T13 are not complete: parallel CI/one required check, full visual CI job, i18n gate, expanded authorization/IDOR/injection/mass-assignment tests and coverage gap closure. | Continue with the first unchecked task after T07 in `docs/tutorial/sprint-05-tutorial.md`. |
| Sprint 6 onward | Observability/security integrations (Sentry, Better Stack, Arcjet, Checkly, PostHog), marketing/SEO/performance/accessibility, and release/deploy automation remain roadmap work unless a feature is independently confirmed in source. | Follow `docs/tutorial/sprint-06-tutorial.md` through Sprint 8 only after current project-state and roadmap are reconciled. |
| Branch target | `AGENTS.md`/roadmap convention says merge to `main`; the current delivery workflow has been merging ticket branches into `staging`. | **Needs Verification:** ask the maintainer which target is authoritative before opening/merging a PR. |

The tutorials' index also says the tutorial text itself is not guaranteed to have been run end-to-end. Treat `pnpm check`, the corresponding tests and the implementation as the behavioral contract.

## Useful references

- [`README.md`](README.md) - repository summary and quick start (its status paragraph needs updating).
- [`AGENTS.md`](AGENTS.md) - coding rules, commands, security and contribution constraints.
- [`docs/roadmap/06-project-state.md`](docs/roadmap/06-project-state.md) - current sprint state and measured results.
- [`docs/tutorial/README.md`](docs/tutorial/README.md) - tutorial index and its verification caveat.
- [`docs/guides/testing.md`](docs/guides/testing.md) - tests, factories, E2E personas and test rules.
- [`docs/guides/database.md`](docs/guides/database.md) - local PGlite, tests and production database guidance.
- [`docs/guides/auth.md`](docs/guides/auth.md) and [`docs/guides/auth-security.md`](docs/guides/auth-security.md) - auth flows and security notes.
- [`docs/guides/multi-tenancy.md`](docs/guides/multi-tenancy.md) and [`docs/guides/rbac.md`](docs/guides/rbac.md) - tenant boundaries and role matrix.
- [`docs/guides/social-auth.md`](docs/guides/social-auth.md) - OAuth setup and callback URLs.
- [`docs/guides/visual-testing.md`](docs/guides/visual-testing.md) - visual baseline process.
- [`docs/tutorial/sprint-00-tutorial.md`](docs/tutorial/sprint-00-tutorial.md) through [`docs/tutorial/sprint-05-tutorial.md`](docs/tutorial/sprint-05-tutorial.md) - historical implementation walkthroughs; compare with source before relying on a step.
