# Releasing

Releases are automatic: after CI succeeds on `main`, Semantic Release reads the Conventional Commits since the previous release and determines the next version.

| Commit | Release | Example |
| --- | --- | --- |
| `fix: …`, `perf: …`, `revert: …` | Patch (`1.2.3` → `1.2.4`) | `fix(auth): reject expired magic links` |
| `feat: …` | Minor (`1.2.3` → `1.3.0`) | `feat(projects): add archive action` |
| `feat!: …` or a `BREAKING CHANGE:` footer | Major (`1.2.3` → `2.0.0`) | See below |
| `docs`, `refactor`, `test`, `ci`, `chore`, `build`, `style` | No release | `docs: fix a typo` |
| `docs(readme): …` | No release | — |

For example, a breaking change can be described in the subject and footer:

```text
feat(auth)!: require email verification before the first sign-in

BREAKING CHANGE: accounts created before 1.4 must verify their email. See the migration note in the PR.
```

## Pre-releases

- The `rc` branch produces versions such as `1.0.0-rc.1`, `1.0.0-rc.2`.
- The `beta` branch produces versions such as `1.1.0-beta.1`.
- Publish a candidate by pushing the corresponding branch. Pre-releases are GitHub prereleases and are not deployed to production.

## What a release does

1. Determines the next version from commits, updates `CHANGELOG.md` and `package.json`.
2. Commits those files as `chore(release): x.y.z [skip ci]`.
3. Creates a `vX.Y.Z` tag and GitHub Release with generated notes.
4. Release automation is defined in [`.github/workflows/release.yml`](../../.github/workflows/release.yml). Deployment configuration is a separate workflow concern.

## Previewing a release safely

Run `pnpm release:dry` from a checked-out release branch (`main`, `rc`, or `beta`) to preview release analysis without publishing. To authenticate the GitHub plugin during a local dry run, provide a GitHub token in your shell environment. In Git Bash:

```bash
GITHUB_TOKEN=$(gh auth token) pnpm release:dry
```

Dry-run mode does not create a release, tag, or release commit.

## Hotfixes and rollback

Fix the issue on a branch and merge a `fix:` commit to produce a patch release. To undo a bad release, ship a `revert:` commit. Before reverting a database change, follow the expand/contract guidance in the [database guide](./database.md#expandcontract) so the rollback code remains compatible with the deployed schema.
