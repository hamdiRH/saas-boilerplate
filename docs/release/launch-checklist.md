# Launch checklist: v1.0.0

`pnpm launch:check <production-url>` automates the machine-checkable lines (open P0/P1 issues, CI and Security on `main`, docs, audit, licences, community files, `/api/health`). Everything else needs a person and a link to proof. Tick a row only with its evidence.

| ☐ | Item | Evidence |
| --- | --- | --- |
| ☐ | All P0/P1 closed; CI green on `main` | `pnpm launch:check` output |
| ☐ | Docs verified from a clean clone on macOS, Linux, Windows (WSL) | table in `docs/roadmap/06-project-state.md` |
| ☐ | Security review and dependency audit done | `docs/security/threat-model.md`, `docs/security/asvs-checklist.md`, audit workflow run |
| ☐ | Production deploy rehearsal incl. rollback | rehearsal log in `docs/guides/deployment.md` |
| ☐ | LICENSE, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY in place | files in the repository root |
| ☐ | Demo deployment live; Checkly green for 7 days | dashboard link |
| ☐ | Final gates on `main`: `pnpm check`, full E2E, visual, Lighthouse | latest CI run |
| ☐ | Email deliverability verified (SPF/DKIM/DMARC pass, mail-tester ≥ 9) | `docs/guides/deployment.md` |
| ☐ | Load smoke test passed on staging | results table in `docs/guides/performance.md` |
| ☐ | Cross-browser matrix complete | `docs/release/browser-matrix.md` |
| ☐ | Beta feedback triaged; zero open P0/P1 | `docs/release/beta-programme.md` |
| ☐ | `CSP_MODE=enforce` in production after a clean report-only week | logs |
| ☐ | `SITE_INDEXING=true`; `LEGAL_NOINDEX=false` **only if** the legal pages were reviewed | environment settings |
| ☐ | Announcement drafted; demo link works | `docs/release/announcement.md` |

## Final gates on `main`

Run on a clean checkout and attach the results to the launch PR:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm e2e
pnpm e2e:visual
pnpm lighthouse
pnpm launch:check https://app.your-domain.example
```

Visual baselines are made on Linux: CI's Visual job is the authority, not a local run. Confirm the same jobs are green in GitHub Actions on the latest `main` commit.

## Demo deployment

Deploy the template as its own product (a second Vercel project or the production environment from the deployment guide) with `SITE_INDEXING=true`, seeded demo data (`pnpm db:seed` once through the Neon direct URL: acceptable **only** on a demo) and `EMAIL_TRANSPORT=console` or a sandboxed mailbox. Point Checkly at it and let it run seven days. Reset the demo weekly if visitors can write data.

## Publishing 1.0.0

Releases are decided by commit messages (see `docs/guides/releasing.md`): a releasable commit on `main` **is** the release. **Do not merge anything that looks like `feat!:` or contains `BREAKING CHANGE:` until every row above is ticked**, because that merge publishes 1.0.0 and starts the production deploy.

1. **Baseline tag**, so the changelog does not start with Sprint 0:

   ```bash
   git switch main && git pull
   git tag -a v0.9.0 -m "chore: baseline before 1.0 (pre-release history is not part of the changelog)"
   git push origin v0.9.0
   ```

   The tag triggers the **Deploy** workflow: treat it as the last rehearsal on the real production environment. Approve it at the `production` gate and watch migrate, smoke test and promote succeed.

2. **The launch commit** (ticked checklist with links, plus the breaking-change marker that makes the version 1.0.0):

   ```text
   feat!: general availability

   BREAKING CHANGE: first stable release. The public conventions documented in docs/guides are stable from 1.0.0; later breaking changes will bump the major version.
   ```

3. **Watch the pipeline:** CI, then Release creates `v1.0.0`, notes and `CHANGELOG.md`; Deploy waits for approval; production reports `1.0.0` at `/api/health`.
4. Edit the GitHub Release notes: a short introduction, highlights, upgrade note, thank-yous.

## Make the repository adoptable

```bash
gh repo edit --template --enable-discussions \
  --description "Open-source Next.js 16 SaaS starter: auth, organizations, RBAC, observability, tests, optional by design" \
  --homepage "https://demo.your-domain.example" \
  --add-topic nextjs --add-topic saas --add-topic boilerplate --add-topic starter-template \
  --add-topic better-auth --add-topic drizzle-orm --add-topic typescript --add-topic tailwindcss
```

Set the social preview image (Settings → General → Social preview) from the generated Open Graph card. Then run `pnpm launch:issues` once to create the v1.1 to v2.0 milestones and one issue per post-launch epic, and add the beta P2 issues to the same board.

## Verify

1. `pnpm launch:check <production-url>` prints no ❌; every manual row above is ticked with evidence.
2. The `v1.0.0` release exists with notes; `git tag -l 'v*'` shows `v0.9.0` and `v1.0.0`; `CHANGELOG.md` starts at 1.0.0.
3. Production serves `1.0.0` at `/api/health`, Sentry shows release `1.0.0`, Checkly is green.
4. The repository shows **Use this template**, Discussions are on, topics are set.
5. Milestones and post-launch issues exist.
6. `docs/release/retrospective.md` is filled in.
