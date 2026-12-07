# Optional modules and the init script

## First run: `pnpm init:template`

Run it once on a fresh clone, from a clean working tree. It asks for (or takes flags for) the name, slug, description, repository, default language and accent colour, rewrites the files that carry the template identity, and creates `.env.local` with a fresh `BETTER_AUTH_SECRET` (an existing secret is kept).

```bash
pnpm init:template --dry-run --yes --name "Acme Cloud" --repo https://github.com/acme/cloud --accent blue
pnpm init:template --yes --name "Acme Cloud" --repo https://github.com/acme/cloud --accent blue
```

| Flag | Effect |
| --- | --- |
| `--dry-run` | Lists what would change; writes nothing |
| `--remove a,b` | Removes optional modules (below) |
| `--remove-roadmap` | Deletes `docs/roadmap` and `docs/tutorial` (the template author's planning documents) |
| `--fresh-git` | Replaces the git history with one initial commit (asks you to type `reset` unless `--yes`) |
| `--no-install` | Skips `pnpm install` after removing modules |
| `--check` | Runs `pnpm check` at the end |

The script is idempotent: a second run with the same answers changes nothing. It replaces both the `OWNER/REPO` placeholders and the template's own repository and owner.

## Removing integrations

Every integration sits behind an adapter and does nothing without its environment variables. To delete one from your project:

```bash
pnpm init:template --remove sentry,posthog
```

| Module | What it is | Removing it |
| --- | --- | --- |
| `sentry` | errors, source maps, Spotlight, Replay | deletes instrumentation, scrubber and config; stubs `src/libs/sentry.ts` and the replay consent component |
| `posthog` | consent-gated analytics | stubs the client, server and provider; removes the `/ingest` rewrites |
| `better-stack` | log shipping | stubs the sink |
| `arcjet` | bots, shield, limits, email validation | stubs `protectRequest` (every request allowed) |
| `checkly` | monitoring as code | deletes config, checks and workflow; the deploy job is cut by its marker |
| `crowdin` | translation sync | deletes config and workflow |
| `storybook` | component workshop | deletes `.storybook`, every `*.stories.tsx`, dependencies and scripts |

The optional variables stay declared in `src/libs/env.ts` (harmless). Delete them by hand if you want a leaner schema, then run `pnpm docs:env`. After a removal the script runs `pnpm install`; then run `pnpm check`.

**Not removable by script** (they touch the database schema and the UI): passkeys, two-factor, admin and impersonation, individual social providers. See [auth.md](./auth.md).

## How it works

- `scripts/lib/modules.ts` is the manifest: files to delete, files to replace with a no-op stub that keeps the same exports, dependencies and scripts to drop.
- A few files cannot be stubbed and carry **marker blocks**: `// @strip:<id>:start` … `// @strip:<id>:end` (`#` in YAML and dotenv). They are removed with the module. `tests/scripts/strip-markers.test.ts` fails if a marker is unbalanced or names an unknown module.
- `.github/workflows/modules.yml` proves, every night and when the stripping code changes, that each module (and all of them together) can be removed and the project still passes typecheck, lint, knip and build.

**Adding a module:** put its vendor SDK behind one adapter, list its files, stubs and dependencies in the manifest, wrap any unavoidable edit in markers, and add the module to the matrix in `modules.yml`.
