<!-- init:title -->

# SaaS Boilerplate

<!-- /init:title -->

<!-- init:description -->

> An open-source Next.js 16 SaaS starter with authentication, organizations and roles, observability, security hardening, and a comprehensive test suite.

<!-- /init:description -->

[![CI](https://github.com/hamdiRH/saas-boilerplate/actions/workflows/ci.yml/badge.svg)](https://github.com/hamdiRH/saas-boilerplate/actions/workflows/ci.yml) [![codecov](https://codecov.io/gh/hamdiRH/saas-boilerplate/graph/badge.svg)](https://codecov.io/gh/hamdiRH/saas-boilerplate) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Release](https://img.shields.io/github/v/release/hamdiRH/saas-boilerplate?include_prereleases)](https://github.com/hamdiRH/saas-boilerplate/releases)

![Landing page](docs/images/landing-light.png)

## Why

Every SaaS starts by rebuilding sign-in, organizations, permissions, email, tests, and CI. This starter provides those foundations so you can focus on what makes your product different.

> **Database: PostgreSQL-first.** Locally the app runs on embedded PostgreSQL (PGlite; nothing to install), and in production it works with Neon or another PostgreSQL service. SQLite and MySQL are not supported in v1.0; see the [database guide](docs/guides/database.md#portability).

## Features

| Area | Included |
| --- | --- |
| Authentication | Email/password, email verification, password reset, magic links, social sign-in, passkeys, TOTP, backup codes |
| Organizations | Personal workspaces, organizations, invitations, owner/admin/member roles, tenant-scoped data access |
| Administration | Platform admin console, audited impersonation, append-only audit log |
| Product example | Tenant-scoped projects with CRUD, search, and pagination |
| Internationalization | English and French, typed messages, Crowdin workflow, RTL-ready layouts |
| Quality | Strict TypeScript, Oxlint, Oxfmt, Knip, Vitest, Playwright, Storybook, coverage gates |
| Observability | Structured logging, request IDs, health endpoint, optional Sentry and Better Stack |
| Security | Security headers, CSP, rate limits, secret scanning, CodeQL, tenant-boundary tests |
| Analytics | Cookie consent and consent-gated PostHog integration |
| SEO and performance | Metadata, hreflang, JSON-LD, Open Graph images, sitemap, robots, Lighthouse budgets |
| Release | Conventional Commits and Semantic Release configuration |

Optional integrations do not require credentials to run locally. Configure only the services you use.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui · Better Auth · Drizzle ORM · PostgreSQL (PGlite / Neon) · next-intl · Zod · React Hook Form · Vitest · Playwright · pnpm.

## Quick start (about 5 minutes)

Prerequisites: **Node.js 22+** and **pnpm 10+** (`corepack enable`). On Windows, use Git Bash or WSL.

```bash
git clone https://github.com/hamdiRH/saas-boilerplate.git my-app
cd my-app
pnpm install
cp .env.example .env.local
pnpm setup:env
pnpm dev
```

Copying `.env.example` provides safe local defaults; `pnpm setup:env` adds a random `BETTER_AUTH_SECRET` to `.env.local`. `pnpm dev` starts the embedded database and Next.js at <http://localhost:3000>.

In a second terminal, initialize and seed the local database once:

```bash
pnpm db:migrate
pnpm db:seed
```

Sign in at <http://localhost:3000/sign-in> with `demo@example.com` / `Demo-Password-123`, or create an account. Verification emails are printed in the terminal; no email service is needed locally.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Embedded database and Next.js development server |
| `pnpm build` / `pnpm start` | Production build and standalone server |
| `pnpm check` | Types, lint, formatting, Knip, configuration checks, and tests |
| `pnpm test` / `pnpm test:browser` / `pnpm test:coverage` | Unit, browser component, and coverage suites |
| `pnpm e2e` / `pnpm e2e:visual` / `pnpm e2e:rtl` | End-to-end, visual, and RTL tests |
| `pnpm docs:screenshots` | Regenerate README screenshots |
| `pnpm storybook` | Run the component workshop |
| `pnpm lighthouse` | Run local performance and accessibility checks |
| `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:studio` / `pnpm db:reset` | Local database workflow |
| `pnpm admin:grant` | Grant platform-admin access to a verified user listed in `ADMIN_EMAILS` |
| `pnpm i18n:check` | Check translations for missing keys and invalid ICU messages |
| `pnpm docs:env` | Regenerate the environment reference |
| `pnpm docs:check` | Verify environment docs and pnpm commands in examples and guides |
| `pnpm release:dry` | Preview release analysis without publishing |

See `package.json` for the complete script list.

## Project structure

```text
src/
  app/[locale]/        Localized routes: marketing, auth, app, and admin
  actions/             Server Actions
  data/                Database access and authorization helpers
  db/                  Drizzle schema and client
  libs/                Integrations and environment configuration
  components/          Shared UI, auth, organization, and marketing components
  locales/             English and French messages
  config/              Brand and site configuration
e2e/  tests/  .storybook/  docs/  scripts/  loadtest/
```

## Documentation

| Start here | Build product | Operate and quality |
| --- | --- | --- |
| [Getting started](docs/guides/getting-started.md) · [Environment](docs/guides/environment.md) | [Adding a feature](docs/guides/adding-a-feature.md) · [Authentication](docs/guides/auth.md) · [Social auth](docs/guides/social-auth.md) | [Testing](docs/guides/testing.md) · [Visual testing](docs/guides/visual-testing.md) · [Observability](docs/guides/observability.md) |
| [Database](docs/guides/database.md) · [Docker](docs/guides/docker.md) | [Auth security](docs/guides/auth-security.md) · [Multi-tenancy](docs/guides/multi-tenancy.md) · [RBAC](docs/guides/rbac.md) | [Security](docs/guides/security.md) · [Performance](docs/guides/performance.md) · [SEO](docs/guides/seo.md) |
| [Troubleshooting](docs/guides/troubleshooting.md) · [Upgrading](docs/guides/upgrading.md) | [i18n](docs/guides/i18n.md) · [Theming](docs/guides/theming.md) · [Accessibility](docs/guides/accessibility.md) | [Releasing](docs/guides/releasing.md) · [AI agents](docs/guides/ai-agents.md) · [Knip](docs/guides/knip.md) · [Azure DevOps](docs/guides/azure-devops.md) |

For repository conventions and architecture boundaries, read [`AGENTS.md`](AGENTS.md).

## Contributing, security, and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow. Please do not report security vulnerabilities in public; follow [SECURITY.md](SECURITY.md). Released under the [MIT License](LICENSE).
