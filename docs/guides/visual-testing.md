# Visual regression testing

`pnpm e2e:visual` compares screenshots (8 pages × light/dark × en/fr × desktop/mobile = 64) with the baselines in `e2e/visual/__screenshots__/`.

## When a visual test fails

1. Download the **playwright-report** artifact of the failed Visual job, or inspect `test-results/*-diff.png` locally.
2. **Intended change?** Add the **`update-snapshots`** label to the PR. A workflow regenerates the baselines on Linux and pushes a `test(visual): update snapshots` commit. Then:
   ```bash
   git pull
   git commit --allow-empty -m "ci: re-run checks" && git push
   ```
   Pushes made by the bot do not trigger CI themselves.
3. **Unintended change?** Fix the code, not the baseline.

## Reviewing baseline changes

GitHub renders PNG diffs in the _Files changed_ tab (2-up / swipe / onion skin). Review spacing, truncated text, dark-mode contrast, French text overflow, and mobile layout.

## Rules

- Never generate or commit baselines from your own machine; fonts and anti-aliasing differ per OS.
- Pages with emails, random slugs, or relative dates must be masked with `data-visual-mask` or excluded from the matrix.
- Linux/macOS developers can generate local baselines in a clean Playwright Docker container, not one sharing their `node_modules`:
  ```bash
  docker run --rm -v "$PWD":/work -w /work -e CI=1 mcr.microsoft.com/playwright:v<VERSION>-noble bash -c "corepack enable && pnpm install --frozen-lockfile && pnpm e2e:visual:update"
  ```
  Replace `<VERSION>` with the installed version from `pnpm exec playwright --version`.
