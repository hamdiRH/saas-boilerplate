<p align="center">
  <img src="docs/images/cover.png" alt="Nexora, a SaaS boilerplate for Next.js 16" width="100%">
</p>

<h1 align="center">Nexora — SaaS Boilerplate</h1>

<p align="center">
  A multi-tenant SaaS starter on Next.js 16: authentication, organizations and roles, a platform admin console,<br>an installable PWA and a layered test suite. Runs locally with no third-party account.
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-339933?logo=nodedotjs&logoColor=white">
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-f69220?logo=pnpm&logoColor=white">
  <a href="https://github.com/hamdiRH/saas-boilerplate/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/hamdiRH/saas-boilerplate/actions/workflows/ci.yml/badge.svg"></a>
</p>

> **Status: pre-1.0, in active development.** Sprints 0–4 and 2.6 are built (2.3 partially). Sprint 5 is built up to task T07. Sprints 6–8 are **planned and have no code yet**. Every feature below is labelled. Last reviewed: 2 December 2026, branch `staging`, commit `4608f1a`.

**New to the project?** Open [`NEW_DEVELOPER_GUIDE.html`](NEW_DEVELOPER_GUIDE.html) in a browser: architecture tour, every ticket of Sprints 0–8, a test card for every built feature, a guided tour and a help-request builder.

## Contents

[Quick start](#quick-start) · [Features](#features) · [Tech stack](#tech-stack) · [Architecture](#architecture) · [Folder structure](#folder-structure) · [Configuration](#configuration) · [Database](#database) · [Commands](#commands) · [Testing](#testing) · [Performance](#performance) · [Security](#security) · [Deployment](#deployment) · [Known issues](#known-issues) · [Roadmap](#roadmap) · [Documentation](#documentation)

## Quick start

**Requirements:** Git, Node.js 22 (`.nvmrc`), pnpm 12.18.0 through Corepack.

```bash
git clone -b staging https://github.com/hamdiRH/saas-boilerplate.git
cd saas-boilerplate
corepack enable
pnpm install
cp .env.example .env.local
pnpm setup:env          # adds a random BETTER_AUTH_SECRET
pnpm dev                # PGlite on :5433, app on http://localhost:3000
```

In a second terminal, first run only:

```bash
pnpm db:migrate
pnpm db:seed
```

Sign in at `http://localhost:3000/sign-in`. Emails (verification, reset, magic link, invitations) are printed in the terminal and saved in `.emails/`.

| Seeded account         | Password            | Role                                   |
| ---------------------- | ------------------- | -------------------------------------- |
| `demo@example.com`     | `Demo-Password-123` | Owner of `demo`                        |
| `teammate@example.com` | `Demo-Password-123` | Member of `demo`                       |
| `other@example.com`    | `Demo-Password-123` | Owner of `other-co` (isolation checks) |
| `admin@example.com`    | `Demo-Password-123` | Platform admin                         |

The seed is for local databases only.

## Features

Legend: ✅ built · 🔌 built, needs keys or a flag · 🟡 partial · 🐞 built with a [known issue](#known-issues) · 🗓️ planned

### Foundation and developer experience (Sprints 0–1)

| Feature                                                                  | Status |
| ------------------------------------------------------------------------ | ------ |
| Strict TypeScript, Tailwind 4, shadcn/ui, Oxlint, Oxfmt, Knip            | ✅     |
| Lefthook, lint-staged, Commitlint, Commitizen                            | ✅     |
| Type-safe environment validation with production safety rules            | 🐞     |
| Drizzle ORM with embedded PGlite locally, PostgreSQL in production       | 🐞     |
| Route groups, responsive app shell, light / dark / system theme          | ✅     |
| English and French with locale-aware routing and a parity test           | ✅     |
| Shared forms, typed Server Action results, error classes, redacting logs | ✅     |
| Contact form (validates and logs; sends no email yet)                    | 🟡     |
| AI agent instruction files (`AGENTS.md`, `CLAUDE.md` and others)         | ✅     |

### Authentication and accounts (Sprints 2–3)

| Feature | Status |
| --- | --- |
| Email and password with required verification, password reset | ✅ |
| Profile, change email, change password, session list and revoke, delete account | ✅ |
| Database-backed rate limiting | ✅ |
| Email transports: console, memory, Resend; translated React Email templates | ✅ (Resend 🔌) |
| Magic links (single use, 5 minutes, never bypass 2FA) | ✅ |
| Social sign-in and account linking: Google, GitHub | 🔌 |
| Social sign-in: Facebook, X, Apple (not end-to-end tested) | 🔌 |
| Passkeys (register, manage, sign in) | 🐞 `PASSKEY_RP_ID` ignored |
| TOTP two-factor, backup codes, trusted devices | ✅ |
| Email one-time code as 2FA fallback | 🐞 button never shown |
| Security page with checkup score and re-authentication for sensitive actions | ✅ |

### Multi-tenancy and administration (Sprint 4)

| Feature | Status |
| --- | --- |
| Organizations, personal workspace, switcher | 🐞 name/slug not validated server-side |
| Invitations: send, accept, resend, revoke, expiry | ✅ |
| Owner / admin / member roles enforced on the server | ✅ |
| Tenant-scoped data access (`tenantDb`) and project CRUD with search and pagination | ✅ |
| Member management, ownership transfer, organization settings and deletion | ✅ |
| Platform admin: users, ban, session revoke, role change | ✅ |
| Impersonation with banner and blocked sensitive operations | ✅ |
| Append-only audit log (no viewer UI) | 🟡 |

### PWA (Sprint 2.6)

| Feature | Status |
| --- | --- |
| Manifest, icons, install prompt, service worker, offline page, update toast | ✅ production build only |
| Web push notifications | 🔌 |
| Advanced offline support (T08) | 🗓️ deferred |

### Azure DevOps (Sprint 2.3)

| Feature                                                               | Status                   |
| --------------------------------------------------------------------- | ------------------------ |
| Boards backlog scripts, mirror CI pipeline, one-way repository backup | 🟡                       |
| Azure deployment pipeline                                             | 🗓️ not in the repository |

### Quality (Sprint 5)

| Task | Deliverable | Status |
| --- | --- | --- |
| T01–T02 | Storybook with 33 stories, theme and language switchers, a11y checks | ✅ |
| T03 | Test factories and a two-tenant test world | ✅ |
| T04 | Isolated E2E database and app, signed-in personas | 🐞 setup failed on Linux |
| T05–T06 | Visual regression matrix and CI baseline workflow | 🟡 no baselines yet |
| T07 | Coverage thresholds and Codecov configuration | ✅ (no CI upload) |
| T08–T09 | Parallel CI, E2E and visual jobs, bundle budget, drift watch | 🗓️ |
| T10–T13 | Translation gate, authorization matrix, abuse-case tests, component gaps | 🗓️ |

### Observability, security and analytics (Sprint 6) 🗓️

Sentry with scrubbing and source maps, Spotlight, Better Stack logs, request correlation, Arcjet (shield, bots, rate limits, email validation), `/api/health` with Checkly, extended security headers, cookie consent, nonce-based CSP, secret scanning, PostHog after consent with typed events.

### Marketing, SEO, i18n, performance and accessibility (Sprint 7) 🗓️

Home, pricing, about and legal pages, working contact email, metadata and hreflang, JSON-LD, Open Graph images, sitemap and robots, Crowdin, loading and empty states, Lighthouse CI, performance tuning, React Compiler decision, WCAG 2.2 AA, RTL readiness, single brand configuration.

### Release, docs and deployment (Sprint 8) 🗓️

Semantic Release, verified guides, Vercel + Neon pipeline (migrate, smoke test, promote, roll back), repository governance, `init:template`, optional module removal, threat model and ASVS pass, k6 load smoke test, launch checklist, `v1.0.0`.

**Not included:** billing and subscriptions.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.4.6 (App Router, Cache Components, typed routes, standalone output), React 19.3.1 |
| Language | TypeScript 7.0.2, strict |
| UI | Tailwind CSS 4.3.5, shadcn/ui, Base UI, next-themes |
| Authentication | Better Auth 1.7.28 and plugins |
| Data | Drizzle ORM 0.45.4, PGlite, Neon / PostgreSQL |
| Validation and forms | Zod 4, React Hook Form, T3 Env |
| i18n | next-intl |
| Email, push, logs | React Email, Resend, web-push, LogTape |
| Testing | Vitest 5, Playwright 1.65.1, Storybook 11 |
| Quality | Oxlint / Ultracite, Oxfmt, Knip, Lefthook, Commitlint |

## Architecture

```mermaid
flowchart TD
  B[Browser] --> P["src/proxy.ts<br/>locale + optimistic cookie redirect"]
  P --> R["Pages and Server Actions<br/>guard, then Zod validation"]
  R --> D["src/data<br/>session, authz, admin, tenantDb"]
  R --> A["Better Auth<br/>/api/auth/[...all]"]
  D --> O[Drizzle ORM]
  A --> O
  O --> DB[("PGlite locally<br/>PostgreSQL in production")]
  A --> E["EmailTransport<br/>console / memory / Resend"]
```

Rules the codebase relies on:

1. The proxy is an optimization, never authorization.
2. Every protected page and Server Action declares a guard; a test enforces it.
3. Tenant data is reached through `tenantDb(organizationId)`; a boundary test enforces it.
4. Non-members receive "not found".
5. Integrations are optional adapters switched on by environment variables.

Decisions are recorded in [`docs/adr/`](docs/adr).

### Routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/contact` (French under `/fr`) |
| Authentication | `/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`, `/two-factor`, `/accept-invitation/[invitationId]` |
| Application | `/dashboard`, `/dashboard/new-organization`, `/dashboard/[orgSlug]`, `…/projects`, `…/projects/[projectId]`, `…/members`, `…/settings` |
| Account | `/dashboard/account/profile`, `security`, `notifications`, `pwa` |
| Platform admin | `/admin`, `/admin/users`, `/admin/users/[userId]` |
| Endpoints | `/api/auth/[...all]`, `/manifest.webmanifest`, `/sw.js` (production build) |

There is no `/api/health` endpoint yet.

### Roles

| Permission                              | Owner |    Admin     | Member |
| --------------------------------------- | :---: | :----------: | :----: |
| Update organization                     |  ✅   |      ✅      |   —    |
| Delete organization, transfer ownership |  ✅   |      —       |   —    |
| Manage members                          |  ✅   | members only |   —    |
| Invite and cancel invitations           |  ✅   |      ✅      |   —    |
| Create, read, update projects           |  ✅   |      ✅      |   ✅   |
| Delete projects                         |  ✅   |      ✅      |   —    |

### Data model

`user`, `session`, `account`, `verification`, `rate_limit`, `two_factor`, `passkey`, `organization`, `member`, `invitation`, `project`, `audit_log`, `push_subscription`.

## Folder structure

```text
.
├── src/
│   ├── app/[locale]/      (marketing) (auth) (app) (admin)
│   ├── app/api/auth/      Better Auth route handler
│   ├── actions/           Server Actions
│   ├── data/              guards and repositories (server only)
│   ├── libs/              auth, env, errors, logger, permissions, email, PWA
│   ├── services/          domain services
│   ├── db/                client, schema, seed, cleanup
│   ├── components/        ui, account, admin, auth, forms, layout, org, pwa
│   ├── validations/       shared Zod schemas
│   ├── hooks/  utils/     client hooks, helpers
│   ├── i18n/  locales/    routing and messages (en, fr)
│   ├── templates/emails/  React Email templates
│   ├── sw/                service worker source
│   └── proxy.ts
├── drizzle/               SQL migrations
├── tests/                 integration tests, factories, utilities
├── e2e/                   Playwright specs and visual matrix
├── scripts/               database, env, PWA, Git and Azure tooling
├── .storybook/            component workshop
├── .github/               CI, security and visual workflows
├── azure-pipelines/       Azure DevOps pipelines
└── docs/                  tutorial, guides, roadmap, adr
```

## Configuration

Copy [`.env.example`](.env.example) to `.env.local`. It documents every variable the code reads and lists planned ones, commented out.

| Group | Main variables | Needed for |
| --- | --- | --- |
| App (required) | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`, `LOG_LEVEL` | Everything |
| Auth (required) | `BETTER_AUTH_SECRET`, `AUTH_RATE_LIMIT`, `AUTH_IP_HEADER` | Everything |
| Database | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Production |
| Email | `EMAIL_TRANSPORT`, `RESEND_API_KEY`, `EMAIL_FROM` | Production |
| Sign-in options | `AUTH_MAGIC_LINK_ENABLED`, `<PROVIDER>_CLIENT_ID` / `_SECRET` | Magic link, social |
| Passkeys and 2FA | `PASSKEY_RP_ID`, `PASSKEY_RP_NAME`, `TOTP_ISSUER`, `AUTH_EMAIL_OTP_ENABLED` | Optional |
| Organizations and admin | `AUTO_CREATE_PERSONAL_ORG`, `ORG_CREATION_LIMIT_PER_USER`, `INVITATION_EXPIRES_DAYS`, `ADMIN_EMAILS`, `ADMIN_REQUIRE_MFA` | Optional |
| PWA and push | `NEXT_PUBLIC_PWA_ENABLED`, `PUSH_ENABLED`, VAPID keys | PWA, push |
| Local builds | `ALLOW_LOCAL_SERVICES` | Local production build. **Never set it in a real deployment.** |

Rules: keep unused `DATABASE_URL*` lines commented (not empty), set `NEXT_PUBLIC_*` before building, never commit `.env.local`.

## Database

| Command | Purpose |
| --- | --- |
| `pnpm db:server` | Embedded PostgreSQL (PGlite) on port 5433 |
| `pnpm db:ping` | Check the connection |
| `pnpm db:generate` | Generate a migration after a schema change |
| `pnpm db:check` | Verify migration consistency |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Insert demo data (idempotent, local only) |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:cleanup` | Remove expired rows |
| `pnpm db:reset` | Drop and rebuild a local database (see known issue; recover with `pnpm db:migrate && pnpm db:seed`) |
| `pnpm admin:grant` | Promote verified users listed in `ADMIN_EMAILS` |

PostgreSQL only. See [`docs/guides/database.md`](docs/guides/database.md).

## Commands

| Group | Commands |
| --- | --- |
| Run | `dev`, `dev:web`, `build`, `start`, `build:sw` |
| Quality | `check`, `typecheck`, `lint`, `lint:fix`, `format`, `format:check`, `fix`, `knip`, `check:env`, `check:agents` |
| Tests | `test`, `test:watch`, `test:browser`, `test:all`, `test:coverage`, `coverage:summary`, `e2e`, `e2e:ui`, `e2e:reset`, `e2e:visual`, `e2e:visual:update` |
| Components | `storybook`, `build-storybook` |
| Database | `db:*`, `admin:grant` |
| Setup | `setup:env`, `auth:schema`, `auth:redirect-uris`, `apple:secret`, `pwa:icons`, `email:dev` |
| Docker | `docker:up`, `docker:down`, `docker:logs` |
| Git and releases | `commit`, `git:pr`, `git:pr2`, `pin`, `versions:record` |
| Analysis | `analyze` |
| Azure | `azure:setup`, `azure:backlog`, `azure:sync` |

Prefix each with `pnpm`. A local production build without a real database needs the flag:

```bash
pnpm db:server                              # separate terminal
ALLOW_LOCAL_SERVICES=true pnpm build
ALLOW_LOCAL_SERVICES=true pnpm start
```

## Testing

| Layer | Location | Command |
| --- | --- | --- |
| Unit | `src/**/*.test.ts` | `pnpm test` |
| Integration (real auth and SQL, in-memory) | `tests/integration/` | `pnpm test` |
| Component (real Chromium) | `src/**/*.test.tsx` | `pnpm test:browser` |
| End to end | `e2e/*.spec.ts` | `pnpm e2e` |
| Visual (8 pages × 2 themes × 2 languages × 2 viewports) | `e2e/visual/` | `pnpm e2e:visual` |
| Component workshop and a11y | `src/components/**/*.stories.tsx` | `pnpm storybook` |

```bash
pnpm exec playwright install chromium
pnpm check
pnpm test:coverage && pnpm coverage:summary
pnpm e2e:reset && CI=1 pnpm e2e
```

### Results at the last review (Linux, Node 22.23.5)

| Check | Result |
| --- | --- |
| `typecheck`, `lint`, `format:check`, `knip`, `check:env`, `check:agents`, `db:check` | Pass |
| `test` | Pass: 70 files, 368 tests |
| `test:browser` | Pass: 22 files, 50 tests |
| `test:coverage` | Pass: 418 tests |
| `build`, `build-storybook` (with `ALLOW_LOCAL_SERVICES=true`) | Pass |
| `CI=1 pnpm e2e` | **Fails in global setup.** With a local retry fix: 33 passed, 1 flaky |
| `e2e:visual` | Not run: no committed baselines |
| `pnpm audit --prod` | 1 critical, 2 moderate (all through `shadcn`) |

Browser tests used a preinstalled Chromium.

### Coverage

| Metric     | Measured | Global floor |
| ---------- | -------- | ------------ |
| Lines      | 52.56 %  | 50 %         |
| Statements | 52.48 %  | 50 %         |
| Branches   | 54.29 %  | 52 %         |
| Functions  | 53.03 %  | 51 %         |

Stricter line floors: `src/data/**` 63 %, `src/libs/**` 80 %. UI primitives, stories, route files, types, locales and the proxy are excluded. Details: [`docs/guides/testing.md`](docs/guides/testing.md).

### Continuous integration

| Workflow | Runs | Contents |
| --- | --- | --- |
| `ci.yml` | Pull requests and pushes to `main` | Quality, unit and browser tests, build, commitlint, E2E |
| `security.yml` | Weekly and on changes | Dependency audit, dependency review, CodeQL |
| `visual-update.yml` | Manual or `update-snapshots` label | Regenerate visual baselines (see known issues) |

Pushes to `staging` do not trigger CI. Coverage, Storybook and visual comparison are not in CI yet. Current status on GitHub: _Needs Verification_.

## Performance

| Measure                        | Value                                                      |
| ------------------------------ | ---------------------------------------------------------- |
| Rendering                      | Partial Prerendering for pages; auth endpoint dynamic      |
| `.next/static`                 | 2.2 MB                                                     |
| All JS and CSS chunks, gzipped | ≈ 502 KiB in total (not per page)                          |
| `pnpm e2e` / `CI=1` / visual   | 3.3 / 2.1 / 3.1 min, as recorded in the project state file |

In place: Server Components by default, Cache Components, partial prefetching, standalone output, indexed tenant queries, an allow-list service-worker cache. Analyze bundles with `pnpm analyze` (_Needs Verification_: not run in this review).

There is **no** Lighthouse baseline, bundle budget or load test yet (Sprints 5 T09, 7 and 8). See [`docs/guides/performance.md`](docs/guides/performance.md).

## Security

| In place | Not yet |
| --- | --- |
| 12–128 character passwords with complexity, required verification | Content-Security-Policy for pages (S6) |
| Sessions re-checked in the database; fresh session for destructive actions | Arcjet, bot protection (S6) |
| Per-IP rate limits stored in the database | Secret scanning guard (S6) |
| `nosniff`, `X-Frame-Options: DENY`, referrer and permissions policies, HSTS in production | Database row-level security (deferred, TD-02) |
| Enumeration-safe magic link and reset flows | Threat model and ASVS pass (S8) |
| Append-only audit log, restricted impersonation |  |

Rate limits per 60 s unless noted: sign-in and sign-up 5; reset, verification and magic link 3; invitations 5; TOTP and backup codes 5 per 10 min; email code 3 per 10 min; other auth endpoints 100.

Behind a proxy other than Vercel, set `AUTH_IP_HEADER` to a header your proxy overwrites.

## Deployment

An automated deployment pipeline is **planned** (Sprint 8). Today:

```bash
docker build \
  --build-arg NEXT_PUBLIC_APP_NAME=Nexora \
  --build-arg NEXT_PUBLIC_APP_URL=https://example.com \
  --target runner -t saas-boilerplate .
```

At runtime provide `BETTER_AUTH_SECRET`, `DATABASE_URL` and email settings. Apply migrations separately with `DATABASE_URL_UNPOOLED` before releasing. For local containers use `pnpm docker:up`; its PostgreSQL is published on port 5434, which the E2E database also uses.

Docker, Vercel and Neon deployments: _Needs Verification_. See [`docs/guides/docker.md`](docs/guides/docker.md).

## Known issues

Found during the 2 December 2026 review. Fix the high ones before any production use.

| Severity | Issue | Suggested fix |
| --- | --- | --- |
| High | Organization name and slug are validated only in the browser; the API accepted reserved and malformed slugs | Server-side organization hooks in `src/libs/auth.ts` |
| High | Critical advisory in `cross-spawn` through `shadcn` | Move `shadcn` to dev dependencies if possible, or override the version |
| High | Empty `DATABASE_URL=` breaks database scripts | Use `\|\|` instead of `??`, or keep the lines commented |
| High | E2E global setup fails with "Connection terminated unexpectedly" | Extend the retry condition in `e2e/helpers/admin.ts` |
| Medium | `db:reset` leaves an empty database | Delay or retry before migrating in `scripts/db-reset.ts` |
| Medium | Email 2FA code button never appears | Pass `emailOtpEnabled` in `two-factor/page.tsx` |
| Medium | `PASSKEY_RP_ID` ignored (typo `PASSEKEY_RP_ID`) | Fix `src/libs/env.ts` |
| Medium | Visual baseline workflow lacks `NEXT_PUBLIC_APP_URL` | Add it to the workflow environment |
| Medium | `main` stops at Sprint 3 and is 42 commits behind `staging`; the tutorials branch from `main` | Merge `staging` through a reviewed pull request, or retarget tutorials and CI |
| Low | One passkey E2E spec was flaky | Tighten the locator |

## Roadmap

| Sprint | Theme | Tickets | Target | Status |
| --- | --- | --- | --- | --- |
| [0](docs/tutorial/sprint-00-tutorial.md) | Foundation and tooling | 15 | `v0.0.1` | ✅ |
| [1](docs/tutorial/sprint-01-tutorial.md) | Data layer, shell, i18n, forms, errors | 16 | `v0.0.2` | ✅ |
| [2](docs/tutorial/sprint-02-tutorial.md) | Authentication core | 16 | `v0.1.0-alpha` | ✅ |
| [2.3](docs/tutorial/sprint-02.3-tutorial.md) | Azure DevOps | 6 | — | 🟡 |
| [2.6](docs/tutorial/sprint-02.6-tutorial.md) | PWA and push | 8 + 1 deferred | — | ✅ |
| [3](docs/tutorial/sprint-03-tutorial.md) | Advanced authentication | 13 | `v0.2.0-alpha` | ✅ |
| [4](docs/tutorial/sprint-04-tutorial.md) | Multi-tenancy, RBAC, admin | 16 | `v0.5.0` | ✅ |
| [5](docs/tutorial/sprint-05-tutorial.md) | Quality and testing | 13 | `v0.5.1` | 🟡 7 of 13 |
| [6](docs/tutorial/sprint-06-tutorial.md) | Observability, security, analytics | 14 | `v0.6.0` | 🗓️ |
| [7](docs/tutorial/sprint-07-tutorial.md) | Marketing, SEO, performance, accessibility | 13 | `v0.8.0-beta` | 🗓️ |
| [8](docs/tutorial/sprint-08-tutorial.md) | Release, docs, deployment, launch | 14 | `v1.0.0` | 🗓️ |

Target versions come from the tutorials; matching Git tags are _Needs Verification_. The tutorials state that they were written rather than executed. For actual progress read [`docs/roadmap/06-project-state.md`](docs/roadmap/06-project-state.md).

## Documentation

| Topic | Link |
| --- | --- |
| Onboarding guide | [`NEW_DEVELOPER_GUIDE.html`](NEW_DEVELOPER_GUIDE.html) |
| Tutorials | [`docs/tutorial/`](docs/tutorial/README.md) |
| Authentication | [auth](docs/guides/auth.md) · [security](docs/guides/auth-security.md) · [social](docs/guides/social-auth.md) |
| Tenancy and roles | [multi-tenancy](docs/guides/multi-tenancy.md) · [RBAC](docs/guides/rbac.md) |
| Data and operations | [database](docs/guides/database.md) · [Docker](docs/guides/docker.md) · [Azure DevOps](docs/guides/azure-devops.md) |
| Quality | [testing](docs/guides/testing.md) · [visual testing](docs/guides/visual-testing.md) · [performance](docs/guides/performance.md) · [Knip](docs/guides/knip.md) |
| Other | [i18n](docs/guides/i18n.md) · [AI agents](docs/guides/ai-agents.md) · [decisions](docs/adr) · [roadmap](docs/roadmap/README.md) |

## Contributing

1. Branch from `staging` (`main` is behind), one ticket per branch.
2. Use Conventional Commits (`pnpm commit`).
3. Run `pnpm check` before opening a pull request.
4. Add tests for new permissions, actions and tenant data.
5. Generate visual baselines in CI only.

## License

The repository has no `LICENSE` file at the reviewed commit, so reuse terms are _Needs Verification_. Add one before sharing or reusing this boilerplate.
