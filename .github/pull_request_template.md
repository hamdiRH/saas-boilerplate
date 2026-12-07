## What and why

<!-- One paragraph. Link the issue: Closes #123 -->

## Type

- [ ] feat
- [ ] fix
- [ ] perf
- [ ] refactor
- [ ] docs
- [ ] test
- [ ] ci / chore

<!-- The commit/PR title decides the release: feat → minor, fix/perf → patch, `!` or BREAKING CHANGE → major -->

## How was it verified?

## Definition of done

- [ ] `pnpm check` passes locally
- [ ] Tests added/updated (behaviour, not only coverage)
- [ ] New Server Action → row in `tests/security/action-registry.ts` (+ matrix case when it is guarded)
- [ ] Tenant data only via `tenantDb`; permissions checked on the server
- [ ] Strings in **both** `en.json` and `fr.json`; `pnpm i18n:check`
- [ ] UI: story added/updated; keyboard + screen-reader sanity check; logical CSS properties; no hard-coded brand/colours
- [ ] Migration is **expand/contract-safe** (additive), or approved in `drizzle/destructive-approved.json` with a reason
- [ ] Docs updated (`docs/guides/…`, `AGENTS.md`, `06-project-state.md` if needed); `pnpm docs:check` passes
- [ ] No secrets, no new `process.env` outside `src/libs/env.ts`; new env var described in `scripts/env-metadata.ts`
- [ ] Conventional commit messages
- [ ] Visual change? Added the `update-snapshots` label and reviewed the images

## Screenshots / notes for reviewers
