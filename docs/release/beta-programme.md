# Beta programme

**Who:** 5–10 developers who have not seen the project. **When:** from the 0.8 beta until two weeks before 1.0. **Ask:** scaffold a project from the template (`pnpm init:template`), deploy it, and file _Beta feedback_ issues. Offer a 30-minute screen-share to two of them and just watch: do not help.

## Labels (create once)

```bash
gh label create beta --color 0E8A16 --force
gh label create triage --color FBCA04 --force
gh label create P0 --color B60205 --description "Blocks launch: security hole, data loss, can't install/run" --force
gh label create P1 --color D93F0B --description "Blocks launch: major feature broken, docs make setup impossible" --force
gh label create P2 --color FEF2C0 --description "Post-launch backlog" --force
gh label create post-launch --color C5DEF5 --force
```

## Triage (within 2 working days of each report)

| Priority | Definition | Decision |
| --- | --- | --- |
| **P0** | security hole, data loss, cannot install/run, cannot sign in | fix now; **blocks launch** |
| **P1** | major feature broken, a doc step that makes setup impossible | fix before launch; **blocks launch** |
| **P2** | annoyance, nice-to-have, rough edge | label `P2` and `post-launch`; goes to the v1.1 board |

Duplicates are linked and closed. Questions move to Discussions. Doc gaps are bugs.

## Metrics to record

| Tester | OS  | Time to first run | Time to first deploy | Failed steps | Verdict |
| ------ | --- | ----------------- | -------------------- | ------------ | ------- |
|        |     |                   |                      |              |         |

Targets: first run ≤ 5 minutes, first deploy ≤ 30 minutes.

## Closing the loop

- Every P0/P1 gets a branch, a test that reproduces it and a `fix:` commit (a `fix:` ships as a patch release, see [releasing.md](../guides/releasing.md)).
- Doc gaps found by testers go straight into the guides; `pnpm docs:check` must stay green.
- Update the project state with: tester count, average time to first run and first deploy, P0/P1/P2 counts, the top three lessons.

## Exit

All P0/P1 closed (`gh issue list --label P0 --state open` and the same for `P1` print nothing); P2s labelled and moved to the post-launch board.
