# Deployment (Vercel + Neon)

## Overview

```text
merge feat/fix → CI passes → Release (tag vX.Y.Z) → Deploy workflow:
  build → migrate (direct Neon URL) → deploy (not live yet) → smoke test /api/health → promote
```

Previews: every pull request/branch gets a Vercel preview **and** its own Neon branch (migrated and seeded by `scripts/vercel-build.mjs`). Staging: the long-lived `staging` branch → `staging.your-domain.example` with the Neon `staging` branch.

Production is deployed by our workflow (`.github/workflows/deploy.yml`), **not** by Vercel's Git integration: `vercel.json` disables auto-deploys for `main`, `rc` and `beta`, so a merge can never ship without passing the migration gate.

## One-time setup (≈ 30 minutes)

1. **Neon** project in a region close to your Vercel region. Branches `main` (production) and `staging`; copy the pooled (host contains `-pooler`) and the direct URL of each.
2. **Vercel** project: import the repository, Node.js 22, leave the build command empty (`vercel.json` provides it), Production Branch = `main`. Add the Neon integration with "Create a branch for each preview deployment" (Preview only). Enable "Automatically expose System Environment Variables" (gives `NEXT_PUBLIC_VERCEL_URL`). Keep Vercel Authentication for previews; for production create a _Protection Bypass for Automation_ secret (the smoke test reaches a deployment that is not live yet).
3. **GitHub**: secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`; an **environment `production`** with a required reviewer and the secret `DATABASE_URL_UNPOOLED`; optional `VERCEL_AUTOMATION_BYPASS_SECRET`, `CHECKLY_API_KEY`, `CHECKLY_ACCOUNT_ID`, `NEON_API_KEY` (+ variable `NEON_PROJECT_ID`).
4. **Resend** domain (SPF, DKIM, DMARC), see [Email](#email).
5. **Domain + HTTPS.** OAuth redirect URIs: `https://<domain>/api/auth/callback/<provider>`.
6. **First deploy:** merge a `feat:`/`fix:` commit (or run the **Deploy** workflow manually) and approve the `production` environment.

`NEXT_PUBLIC_APP_URL` is optional on previews: `src/libs/app-url.ts` falls back to `https://$NEXT_PUBLIC_VERCEL_URL`, so sign-in cookies, trusted origins and email links follow the preview's own host. Passkeys use the host of that URL as their relying-party id: a passkey registered on production does not exist on previews, by design.

## Environment variables

| Environment | Notes |
| --- | --- |
| Production | `NEXT_PUBLIC_APP_URL` exact (no trailing slash) · unique `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) · `DATABASE_URL` = Neon `main`, **pooled** · `DATABASE_URL_UNPOOLED` = direct (used by the GitHub workflow, not by the app) · `EMAIL_TRANSPORT=resend` + `EMAIL_FROM` + `RESEND_API_KEY` · `AUTH_RATE_LIMIT=on` · production OAuth credentials · `ADMIN_EMAILS` |
| Preview | The same set **without** `NEXT_PUBLIC_APP_URL`, with `EMAIL_TRANSPORT=console`, test OAuth apps (or none) and `SITE_INDEXING=false`. The Neon integration injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED` |

The full, generated table is in [environment.md](./environment.md). To compare a Vercel environment against it:

```bash
pnpm dlx vercel link
pnpm dlx vercel env pull .env.vercel.check --environment=production
```

Compare, then delete `.env.vercel.check` (it contains secrets).

## Production checklist

`NEXT_PUBLIC_APP_URL` exact · unique `BETTER_AUTH_SECRET` · pooled `DATABASE_URL` · `EMAIL_TRANSPORT=resend` + verified domain · `AUTH_RATE_LIMIT=on` · OAuth redirect URIs · `CSP_MODE=report-only` for the first week, then `enforce` · `SITE_INDEXING` (`false` until launch day) and `LEGAL_NOINDEX` (`true` until the legal pages are reviewed) · Checkly pointed at production · `ADMIN_EMAILS` + `pnpm admin:grant`.

## Preview databases

`scripts/vercel-build.mjs` is the only build command Vercel runs.

- **Preview:** `pnpm db:migrate` against the preview's own Neon branch, then `scripts/seed-if-empty.ts` (demo accounts, only when the database has no users, so a redeploy never duplicates data).
- **Production:** the script never touches the database; the deploy workflow migrates **before** promoting.

`pnpm db:seed` refuses every non-local database because the demo password is public. `seed-if-empty.ts` is the single, deliberate exception and only runs when `VERCEL_ENV=preview` (previews sit behind Vercel Authentication). It exits with an error for any other environment.

## Email

Use a **sub-domain** (for example `mail.your-domain.example`) so your root domain's mail reputation stays separate.

1. Resend → Domains → Add Domain; add the SPF and DKIM records it lists, then Verify.
2. DMARC at `_dmarc.your-domain.example`, starting in monitoring mode:

   ```text
   v=DMARC1; p=none; rua=mailto:dmarc@your-domain.example; adkim=s; aspf=s
   ```

   After 2–4 weeks of clean reports move to `p=quarantine`, then `p=reject`.

3. `EMAIL_FROM="Your Product <noreply@mail.your-domain.example>"`.
4. Test every template on staging with `EMAIL_TRANSPORT=resend` to a Gmail and an Outlook address:

| Template                  | How to trigger                  |
| ------------------------- | ------------------------------- |
| Verify your email         | sign up · "resend verification" |
| Reset your password       | "forgot password"               |
| Magic link                | sign in with a magic link       |
| Change email confirmation | account → email                 |
| Organization invitation   | invite a member                 |
| Email OTP (if enabled)    | two-factor via email            |

For each: it arrives in the **inbox** (not spam); Gmail → Show original → `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`; links point at the right host; French and English render. Send one to <https://www.mail-tester.com> and aim for **≥ 9/10**.

## Custom domain & HSTS

HTTPS certificates are automatic once the domain is added in Vercel. HSTS is sent with `includeSubDomains; preload`. **Decision: HSTS preload submission is deferred** until one month of stable HTTPS on every sub-domain (preloading is hard to undo and covers all sub-domains). Record the date you decide to submit here: _(decision date: …)_.

## Migrations: the rule

Expand/contract only (see [database.md](./database.md)). The pipeline runs the migration **before** the new code is live, so the _previous_ code must keep working with the new schema. `pnpm check:migrations` blocks destructive SQL unless a human approved it.

## Rollback runbook

| Situation | Action | Time |
| --- | --- | --- |
| Bad release, schema fine | Vercel → Deployments → previous production deployment → **Instant Rollback** (or `vercel rollback`). Then ship a `revert:` commit. | ~1 min |
| Bad migration (expand/contract was respected) | Roll the app back as above; the old code works with the new schema. Fix forward with a new migration. | ~1 min + fix |
| Data damaged | Neon → Branches → **Restore** `main` to a timestamp before the incident (take a branch first). Roll the app back to the version that matched that schema. | 5–15 min |
| Deploy pipeline failed before "promote" | Nothing to do: production still serves the old version. Read the failed step, fix, re-run. | — |

Never edit production data by hand without a Neon branch or backup first.

## Rehearsal log

| Date | Scenario                                     | Detection | Recovery time | Notes |
| ---- | -------------------------------------------- | --------- | ------------- | ----- |
|      | breaking migration on staging, then rollback |           |               |       |

## Appendix: Docker / standalone

See [docker.md](./docker.md). Provide the same environment variables and run migrations as a separate job (`pnpm db:migrate`) against `DATABASE_URL_UNPOOLED`.
