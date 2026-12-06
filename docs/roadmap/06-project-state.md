# Project state

Update this file at the end of every sprint. It is the first file an agent or a new developer reads.

## Sprint 8 — in progress

- **Last completed task:** S8-T05 · **Next task:** S8-T06
- **Release configuration:** Semantic Release 24.2.9 and its plugins are pinned to support the repository's Node 22 runtime; releases use Conventional Commits and `v${version}` tags.
- **Release workflow:** `.github/workflows/release.yml` waits for successful CI on `main`, `rc`, or `beta` and skips a branch that moved. Configure `RELEASE_TOKEN` and branch-ruleset bypass in GitHub before enabling actual releases.
- **Release-tag migration:** No Git tags exist in the repository, so there were no milestone tags to rename.
- **Root documentation:** README and MIT license, contributor guidance, and security policy are present; the existing Code of Conduct links to the official Contributor Covenant.
- **README screenshots:** `pnpm docs:screenshots` passed 3/3 on the local development server and generated light/dark landing, projects, and account-security images. A clean-clone first-run time remains to be measured.
- **Guides (S8-T04):** Added getting-started, generated environment, and PostgreSQL migration guides; updated auth feature guidance. The environment checker covers all 59 variables in `src/libs/env.ts`. Quick start copies `.env.example`; `setup:env` now replaces its blank secret placeholder without creating a duplicate key.
- **Verification (S8-T04):** `pnpm docs:env`, `pnpm docs:check-env`, focused script tests, and `pnpm check` passed (761 unit, 103 browser). A full clean-clone first run was not measured.
- **Guides and docs checks (S8-T05):** Expanded the multi-tenancy, RBAC, testing, observability, security, theming, and release guides; added feature-development, SEO, upgrading, and troubleshooting guides. The root README links every guide. Replaced the stale secondary docs indexes with maintained navigation. `pnpm docs:check` validates the generated environment reference and pnpm commands in checked documentation.
- **Documentation CI (S8-T05):** Added Lychee link checking, documentation consistency checks, and a timed clean quick-start workflow. A local scan found no broken relative Markdown links in 61 checked files.
- **Verification (S8-T05):** `pnpm check` passed: 762 unit tests and 103 browser tests, with typecheck, lint, formatting, Knip, environment, i18n, docs, and database checks green. `pnpm docs:check` verified all 59 environment variables and documented commands in 28 files.
- **External validation outstanding:** The GitHub documentation workflow has not run in this session. The README quick start has not been manually verified on two operating systems; Windows was the only manually available OS.
- **Roadmap source:** The Sprint 8 tutorial is present; its companion `docs/roadmap/sprint-08-release-launch.md` is not present in this checkout.

## Sprint 5 — historical details

- **Last completed task:** S5-T13 · **Next task:** Sprint 5 wrap-up
- **E2E isolation:** Playwright uses its own PGlite database on port 5434 (`local.e2e.db`) and app on port 3100; `E2E_DEV=1` opts into the development server locally
- **E2E personas:** Global setup creates owner, organization admin, member, and platform-admin sessions through the app API; persona state is stored under ignored `e2e/.auth/`
- **Visual harness:** 64 screenshot cases cover six public pages and two authenticated pages across en/fr, light/dark, and desktop/mobile. Local snapshots were generated and compared successfully but removed; official baselines will be produced by the T06 CI workflow.
- **Visual baseline process:** `.github/workflows/visual-update.yml` regenerates baselines on Linux for labeled same-repository PRs or manual dispatch; the pre-commit hook blocks local snapshot commits. The workflow is ready; initial committed baselines await its first authorized run.
- **Coverage (S5-T13):** 68.06% lines, 67.04% functions, 67.77% statements, and 64.18% branches; enforced floors are 68/67/67/64. UI line coverage: forms 96%, auth 84%, org 72%, account 83%. `src/data/**` is 74.39% (floor 74) and `src/libs/**` is 83.88% (floor 83).
- **Coverage deviation:** The tutorial's 80/80/70 global and 85% `src/data/**` / `src/libs/**` goals were not reached by the scoped component work. Floors were raised to the highest whole percentages below measured coverage; no code was excluded. The remaining gap includes untested PWA/service-worker and other non-UI modules.
- **Browser stability:** 89 component tests passed in five consecutive runs.
- **Mutation spot-checks:** Removing the backup-code completion guard, the MFA redirect branch, or the default invitation role caused its targeted regression test to fail.
- **Measured:** `pnpm test:coverage` passed 114 files and 622 tests at the final thresholds. Auth-backed invitation and TOTP integration cases use 15-second per-test timeouts so coverage instrumentation does not exceed Vitest's 5-second default.
- **Measured:** `pnpm e2e` passed 30 tests with 4 PWA tests skipped in 3.3 minutes; `CI=1` E2E passed all 34 tests in 2.1 minutes; `pnpm e2e:visual:update` generated 64 snapshots and `pnpm e2e:visual` compared all 64 in 3.1 minutes. A deliberate large visual change caused the corresponding screenshot tests to fail. No comparable pre-S5-T04 duration was recorded.

## Sprint 4 — completed

- **Last completed sprint:** Sprint 4 · **Current sprint:** Sprint 5 · **Release target:** 0.5 MVP
- **Tables:** `organization`, `member`, `invitation`, `project`, `audit_log` (append-only trigger); `session.active_organization_id`, `session.impersonated_by`, and `user.role`, `user.banned`, `user.ban_reason`, `user.ban_expires`
- **Env vars:** `AUTO_CREATE_PERSONAL_ORG`, `ORG_CREATION_LIMIT_PER_USER`, `INVITATION_EXPIRES_DAYS`, `ADMIN_EMAILS`, `ADMIN_REQUIRE_MFA`
- **Routes:** `/dashboard/<orgSlug>` and its `projects`, `projects/[id]`, `members`, and `settings` pages; `/dashboard/new-organization`; `/accept-invitation/[invitationId]`; `/admin/users` and `/admin/users/[userId]`
- **Helpers:** `requireOrgMember`, `requirePagePermission`, `requirePermission`, `withOrgPermission`, `requireAdmin`, `getAdminOrThrow`, `tenantDb`, `audit`, `hasPermission`, `wouldLeaveNoOwner`, `canManageTarget`
- **Demo data:** `demo@example.com` (owner of `demo`), `teammate@example.com` (member of `demo`), `other@example.com` (owner of `other-co`), and `admin@example.com`; all use `Demo-Password-123` in the local seed
- **Decisions:** ADR-005 accepted; tenant scoping uses `tenantDb` and isolation tests, while RLS is deferred as `TD-02`; organization roles are separate from platform-admin role; admin trust-device behavior remains enabled (`TD-12`)
- **Deviations:** Better Auth 1.7.28 API names were verified against the pinned version (`organization.inviteMember`, `acceptInvitation`, `setActive`, plus the admin ban/impersonation methods); no tenant or authorization assertions were relaxed. Next.js 16 requires the invitation page's request-time content below a Suspense boundary; streamed not-found responses may carry HTTP 200 while rendering not-found UI and `noindex`; Playwright uses one worker because parallel E2E requests can reset the single-connection PGlite server
- **Measured:** `pnpm check` passed with 365 unit and 50 browser tests; `CI=1 pnpm e2e` passed 30/30; the tenancy/admin E2E repeat run passed 25/25; `tests/integration/tenancy.test.ts` contains 12 isolation and authorization cases
- **Release:** Work is pushed to `staging`; no `main` merge or `v0.5.0` tag was made

## Sprint 1 — completed

- **Last completed sprint:** Sprint 1 · **Current sprint:** Sprint 2
- **What exists:** DB layer (Drizzle, PGlite dev server, pool config), `app_meta` table (removed in Sprint 2), route groups, theme, shadcn set, next-intl (en, fr), form components, `createAction`, `AppError`, LogTape, Playwright smoke tests
- **Env vars:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DB_SERVER_PORT`, `LOG_LEVEL`
- **Migrations:** `0000_…` (`app_meta`) · **Tables:** `app_meta`
- **Routes:** `/`, `/contact`, `/sign-in`, `/sign-up`, `/dashboard`, `/admin` (+ `/fr/…`)
- **Measured:** `createTestDb` duration, PGlite concurrent-connection result (R-02), CI duration
- **Deviations:** `pg` driver for every environment (no Neon-specific driver); DB port 5433; routes built before `[locale]` then moved; ticket order changed (T04→T03, T14/T15→T13); no `NEXT_PUBLIC_DEFAULT_LOCALE` (routing config is the single source of truth); `db:reset` also seeds

## Sprint 2 — completed

- **Last completed sprint:** Sprint 2 · **Current sprint:** Sprint 3
- **Tables:** `user`, `session`, `account`, `verification`, `rate_limit` (migrations `0001_…`)
- **Env vars:** `BETTER_AUTH_SECRET`, `EMAIL_FROM`, `RESEND_API_KEY`, `EMAIL_TRANSPORT`, `AUTH_RATE_LIMIT`
- **Routes:** `/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`, `/dashboard`, `/dashboard/account/profile`, `/dashboard/account/security`, `/api/auth/*`
- **Helpers:** `requireSession`, `requireGuest`, `getSessionOrThrow`, `withAuth`, `sendEmail`, `runInBackground`, `createAuth(db)`, `sanitizeCallbackUrl`, `applyActionError`
- **Demo user:** `demo@example.com` / `Demo-Password-123` (seed, local database only)
- **Deviations:** no `BETTER_AUTH_URL`; no dev-email HTTP route (E2E reads `.emails/`); `sendOnSignIn: false` with explicit resend; DAL disables cookie cache; reordered tickets; Better Auth option names verified/changed (see the auth guide)
- **Measured:** CI duration, E2E duration

## Post-Sprint-2 audit fixes (`fix/audit-sprint-2`)

- New env vars: `AUTH_IP_HEADER` (trusted client-IP header for rate limiting), `ALLOW_LOCAL_SERVICES` (CI/e2e only)
- In production, `DATABASE_URL` is required and `EMAIL_TRANSPORT` may not be `console` or `memory`
- `db:seed` refuses any non-local database
- `/admin` now calls `requireSession()`; the guard-coverage test covers `(admin)` as well as `(app)`
- Server Actions can run a `guard` before input validation (`createAction(schema, handler, { guard })`)
- `rate_limit.key` has a unique index (migrations `0002_dedupe_rate_limit`, `0003_…`)
- `pnpm db:cleanup` purges expired sessions, verification tokens and stale rate-limit rows
- Baseline security headers (`src/libs/security-headers.ts`); Geist fonts are self-hosted (`geist` package)
- CI runs unit tests and `db:check`; `.github/workflows/security.yml` adds dependency audit, dependency review and CodeQL
- Dependencies are pinned exactly; `@types/node` follows the Node 22 engine

## Nexora branding (D13, `feat/d13-nexora-brand`)

- Default app name is **Nexora** (`src/libs/env.ts`, `.env.example`, CI env); runtime copy uses `brand.name` and `{appName}` rather than a duplicated locale key
- The original D13 brand-board values were in `src/styles/global.css`; Sprint 7 T13 moved tokens to `src/styles/theme.css` and made neutral the default, with blue and green accent presets
- Light-mode muted text remains darker than the brand-board `#94A3B8` to meet WCAG AA; the contrast suite checks light/dark and each accent
- Fonts: **Plus Jakarta Sans** (Inter Variable as fallback), self-hosted via `@fontsource-variable/*`; Geist Mono is kept for code
- Sprint 7 T13 adds neutral, blue, and green accent presets, shared Logo placement, and token tests in `src/styles/theme.css`.
- Rebrand smoke drill: **1.1 min** for an isolated `Acme Cloud`/blue production build and browser checks of `/`, `/pricing`, and `/sign-in` in light/dark; the logo letter rendered `A`. No local env file was changed.

## Observability follow-up

- **TD-14** — Log batches can be lost when a serverless function is frozen before delivery; use Better Stack's Vercel integration in production.
