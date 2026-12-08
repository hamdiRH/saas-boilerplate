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
4. Release automation is defined in [`.github/workflows/release.yml`](../../.github/workflows/release.yml). A pushed `v*` tag then starts the gated [deploy workflow](./deployment.md).

## Previewing a release safely

Run `pnpm release:dry` from a checked-out release branch (`main`, `rc`, or `beta`) to preview release analysis without publishing. To authenticate the GitHub plugin during a local dry run, provide a GitHub token in your shell environment. In Git Bash:

```bash
GITHUB_TOKEN=$(gh auth token) pnpm release:dry
```

Dry-run mode does not create a release, tag, or release commit.

## Hotfixes and rollback

Fix the issue on a branch and merge a `fix:` commit to produce a patch release. To undo a bad release, ship a `revert:` commit. Before reverting a database change, follow the expand/contract guidance in the [database guide](./database.md#expandcontract) so the rollback code remains compatible with the deployed schema.

## Repository governance (as code)

| File | What it does |
| --- | --- |
| `.github/rulesets/main.json` | Branch protection for `main`: no deletion or force-push, pull request required, `CI OK`, `Secret scan` and `CodeQL` must pass |
| `.github/CODEOWNERS` | Reviewers for security-critical paths (`src/data`, `src/actions`, auth, permissions, `drizzle`, workflows) |
| `.coderabbit.yaml` | AI review with path-specific instructions that reflect our rules. Advisory only |
| `.github/dependabot.yml` | Weekly grouped updates; commits are `chore(deps)` / `ci(deps)`, so they never release by themselves |
| `.github/workflows/dependabot-automerge.yml` | Auto-merges **patch** updates once the required checks pass. Minor and major updates wait for a human |

Apply the ruleset (replace the one you created by hand so there are no duplicates):

```bash
gh api repos/{owner}/{repo}/rulesets --jq '.[] | "\(.id) \(.name)"'
gh api repos/{owner}/{repo}/rulesets/<old-id> --method DELETE
gh api repos/{owner}/{repo}/rulesets --method POST --input .github/rulesets/main.json
```

`actor_id: 5` is the repository **Admin** role. The owner of `RELEASE_TOKEN` uses it to push the release commit through the ruleset. Confirm the role id in GitHub's rulesets documentation before relying on it. A solo maintainer can keep `required_approving_review_count` at `0`; a team should use `1` and enable `require_code_owner_review`.

Settings that cannot live in the repository:

0. Create the **`RELEASE_TOKEN`** secret: a fine-grained PAT (or GitHub App token) with Contents, Issues and Pull requests write, owned by someone in the ruleset bypass list, then run `gh secret set RELEASE_TOKEN`. Without it the Release workflow stops at the `Require RELEASE_TOKEN` step.
1. Install the **CodeRabbit** GitHub App on the repository.
2. Settings → General → Pull Requests → **Allow auto-merge**.
3. Add the `CI OK` required check by hand if the ruleset API is not available to your token.
