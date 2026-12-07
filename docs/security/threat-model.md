# Threat model

STRIDE: **S**poofing · **T**ampering · **R**epudiation · **I**nformation disclosure · **D**enial of service · **E**levation of privilege. Severity: **H**igh / **M**edium / **L**ow (impact × likelihood, before controls). Every **H** has a control **and** a test.

Every control and proof below was checked against the repository when this document was written. If a file is renamed, `git ls-files | grep <name>` finds the new location; fix the row.

## Assets

Accounts and credentials · sessions · organization data (tenant isolation) · admin powers (impersonation) · email delivery · secrets · availability.

## Trust boundaries

```text
Browser ──(1)── App (Next.js on Vercel) ──(2)── Database (Neon)
                   │  ├──(3)── Email provider (Resend)
                   │  ├──(4)── OAuth providers (Google, GitHub…)
                   │  ├──(7)── Telemetry (Sentry, Better Stack, PostHog, Arcjet)
                   └──(5)── Admin console / impersonation
CI/CD & dependencies ──(6)── everything above
```

## 1 · Browser ↔ App

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 1.1 | Credential stuffing / brute force on sign-in | S | H | Better Auth rate limits (`AUTH_RATE_LIMIT`); Arcjet limits per IP and per address; uniform error `INVALID_EMAIL_OR_PASSWORD` | `src/libs/auth-rate-limit.test.ts`, `e2e/auth.spec.ts`, `src/libs/arcjet.test.ts`, `tests/security/idor.test.ts` |
| 1.2 | Account enumeration (sign-in, reset, sign-up) | I | M | identical responses; timing parity check | `tests/security/idor.test.ts`, `tests/security/timing.test.ts` |
| 1.3 | Session theft / fixation | S | H | Better Auth session cookies (library defaults `HttpOnly` and `SameSite=Lax`; `Secure` in production via `useSecureCookies`: verify on staging, ASVS 3.4); new session on sign-in; sensitive actions require a _fresh_ session (`requireFreshSession`, `freshAge`) | `src/actions/organization.test.ts`, `src/actions/org-members.test.ts`, `e2e/auth*.spec.ts` |
| 1.4 | CSRF | T | H | `SameSite=Lax` cookies; Better Auth origin checks (`trustedOrigins`, from `NEXT_PUBLIC_APP_URL`); Server Actions' built-in origin check | `e2e/auth.spec.ts`; ASVS 4.2.2 manual check |
| 1.5 | XSS | T/I | H | React escaping; `dangerouslySetInnerHTML` only in `src/components/seo/json-ld.tsx` (JSON-LD serializer escapes `<`); contact email HTML-escaped; CSP restricts every source except inline scripts (see accepted risks) | `src/libs/json-ld.test.ts`, `src/libs/csp.test.ts`, `e2e/csp.spec.ts`, `src/actions/contact.test.ts` |
| 1.6 | Clickjacking | T | M | `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'` | `src/libs/security-headers.test.ts`, `e2e/security-headers.spec.ts`, `src/libs/csp.test.ts` |
| 1.7 | Open redirect after sign-in | S | M | `sanitizeCallbackUrl` (`src/utils/safe-redirect.ts`) allows same-origin paths only | `e2e/auth.spec.ts`; **gap:** no dedicated unit test for `safe-redirect.ts` (ticket it) |
| 1.8 | Bots / scraping / abuse of public forms | D | M | Arcjet shield + bot detection; contact honeypot + per-IP limit | `src/libs/arcjet.test.ts`, `src/actions/contact.test.ts` |
| 1.9 | Tracking without consent | I | M | consent default-denied, GPC respected, nothing loads before consent | `src/libs/consent.test.ts`, `e2e/consent.spec.ts`, `e2e/analytics.spec.ts` |
| 1.10 | Mass assignment / prototype pollution via request bodies | T | M | Zod strips unknown keys; hostile JSON test | `tests/security/idor.test.ts` |
| 1.11 | Phishing via our emails (spoofed sender) | S | M | SPF, DKIM, DMARC on the sending domain | deliverability checklist in `docs/guides/deployment.md` |

## 2 · App ↔ Database

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 2.1 | SQL injection | T | H | Drizzle parameterised queries only; hostile-input test | `tests/security/idor.test.ts` |
| 2.2 | **Cross-tenant data access (IDOR)** | I/E | H | every tenant query scoped via `tenantDb`; the boundary test forbids raw access outside the data layer; role read from the database on every request | `src/data/tenant-boundary.test.ts`, `src/data/tenant-db.test.ts`, `e2e/tenancy.spec.ts`, `tests/security/idor.test.ts`, `tests/security/authz-matrix.test.ts` |
| 2.3 | Missing authorization on a new Server Action | E | H | `createAction` + `withAuth`/`withOrgPermission`; the registry meta-test fails on unclassified actions | `tests/security/action-coverage.test.ts`, `tests/security/authz-matrix.test.ts` |
| 2.4 | Destructive or breaking migration reaching production | T/D | H | expand/contract rule, `pnpm check:migrations`, migrate-before-promote pipeline with approval | `tests/scripts/check-migrations.test.ts`, `.github/workflows/deploy.yml` |
| 2.5 | Audit trail tampering | R | M | `audit_log` is append-only (database trigger, migration `0013`) | `tests/integration/audit.test.ts` |
| 2.6 | Connection exhaustion | D | M | pooled `DATABASE_URL`, small per-instance pool, health check | `src/data/health.test.ts`, `e2e/health.spec.ts`, load smoke test (`loadtest/smoke.js`) |
| 2.7 | Secrets/PII in logs | I | H | redaction before every sink; request id instead of personal data | `src/libs/logger-redaction.test.ts`, `src/libs/logger-betterstack.test.ts` |

## 3 · App ↔ Email provider

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 3.1 | Header/HTML injection through user input in emails | T | M | `singleLine` + `escapeHtml` | `src/libs/email/sanitize.test.ts`, `src/actions/contact.test.ts` |
| 3.2 | Email bombing a victim through our forms | D | M | per-address limits (Arcjet + Better Auth), enumeration-safe magic-link policy | `src/libs/arcjet.test.ts`, `src/libs/auth-rate-limit.test.ts` |
| 3.3 | Token leakage in links (referrer, logs, analytics, Sentry) | I | H | `Referrer-Policy`, scrubbing of `token`/`code` parameters (Sentry, analytics) | `src/libs/security-headers.test.ts`, `src/libs/sentry-scrub.test.ts`, `src/libs/analytics/hosts.test.ts` |
| 3.4 | Provider outage blocks sign-up | D | L | transports are pluggable; errors surfaced, not swallowed | email transport tests |

## 4 · App ↔ OAuth providers

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 4.1 | Account takeover by auto-linking an unverified provider email | S/E | H | linking only for trusted providers with verified emails | social-auth tests, `docs/guides/social-auth.md` |
| 4.2 | Redirect URI / state tampering | T | M | exact redirect URIs per environment; Better Auth state + PKCE | `e2e/auth-advanced.spec.ts`, provider checklist in `docs/guides/social-auth.md` |
| 4.3 | Provider secret leak | I | H | server-only env (T3 Env), secret scanning, rotation table | `pnpm check:env`, gitleaks (`.github/workflows/security.yml`), `docs/guides/security.md` |

## 5 · Admin and impersonation

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 5.1 | Normal user reaches admin features | E | H | `getAdminOrThrow` on every admin action and page | `tests/security/authz-matrix.test.ts`, `src/actions/admin.test.ts`, `e2e/rbac-ui.spec.ts` |
| 5.2 | Admin abuses impersonation (changes password, deletes account, edits security) | E/R | H | impersonation guard blocks sensitive auth endpoints; every start/stop **audited** | `src/libs/impersonation-guard.test.ts`, `e2e/admin.spec.ts` |
| 5.3 | Admin account takeover | E | H | admin role granted only via script to _verified_ users; optional MFA requirement (`ADMIN_REQUIRE_MFA`) | `src/actions/admin.test.ts`, `docs/guides/auth-security.md` |
| 5.4 | Impersonated actions attributed to the wrong person (incl. analytics) | R | L | audit entries carry both ids | admin tests |

## 6 · CI/CD and supply chain

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 6.1 | Malicious/vulnerable dependency | T | H | Dependabot (grouped, patch auto-merge only), `pnpm audit`, OSV scan, licence allow-list | `.github/workflows/audit.yml`, `pnpm licenses:check` |
| 6.2 | Secret committed | I | H | gitleaks (hook + history scan), GitHub push protection | `.github/workflows/security.yml` |
| 6.3 | Workflow abuse by forks/PRs | E | M | least-privilege `permissions`, secrets only in environments, forks get no secrets | CODEOWNERS covers `/.github/` |
| 6.4 | Bad migration or code reaching production | T/D | H | gated deploy: approval → migrate → smoke test → promote; instant rollback | `.github/workflows/deploy.yml`, rehearsal log in `docs/guides/deployment.md` |
| 6.5 | Unreviewed change to security-critical paths | T | M | CODEOWNERS, CodeRabbit path instructions, required checks | `.github/rulesets/main.json` |

## 7 · Third-party telemetry

| # | Threat | STRIDE | Sev | Control | Proof |
| --- | --- | --- | --- | --- | --- |
| 7.1 | Personal data sent to Sentry | I | H | Sentry's default (no PII; `sendDefaultPii` is not enabled), `beforeSend` scrubber, replay consent-gated | `src/libs/sentry-scrub.test.ts` |
| 7.2 | Vendor outage takes the site down | D | M | every adapter fails open or no-ops; bounded queues | `src/libs/arcjet.test.ts`, `src/libs/logger-betterstack.test.ts` |

If you remove a module with `pnpm init:template --remove …`, its proof files go with it; keep the rows for the modules you kept.

## Accepted risks

| Risk | Why accepted | Revisit |
| --- | --- | --- |
| **Scripts may run inline: the CSP has no nonce** (`script-src 'self' 'unsafe-inline'` on every route, see `src/libs/csp.ts` and the assertion in `src/libs/csp.test.ts`). The CSP therefore limits where data can go and what can frame the app, but does not stop an injected inline script | React escaping and the single audited `dangerouslySetInnerHTML` are the XSS defences; a per-request nonce would force dynamic rendering of marketing pages | v1.1 |
| App-level tenant scoping only (no Postgres RLS), TD-02 | Evaluated in ADR-005; mitigated by `tenantDb`, the boundary test and isolation tests | v1.1 |
| Logs batched on serverless may be lost, TD-14 | Use Better Stack's Vercel integration in production (`docs/guides/observability.md`) | v1.1 |
| CSP report endpoint is unauthenticated | Body capped at 10 KB; only logs a clipped line | v1.1 |
| Visual/E2E on Chromium only | cost | post-launch |

## Review

Re-read this document at every minor release and whenever a trust boundary changes (new provider, new admin power, new data flow).
