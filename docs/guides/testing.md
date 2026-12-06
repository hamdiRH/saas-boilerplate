# Testing

## Five test layers

1. **Unit:** pure validation, permissions, formatting, and helpers (`pnpm test`).
2. **Integration:** real Drizzle/Better Auth flows against an isolated in-memory PGlite database, also run by `pnpm test`.
3. **Browser components:** interactive components in Chromium with localized messages and navigation mocks (`pnpm test:browser`).
4. **End-to-end:** Playwright exercises complete user flows against a separate PGlite database and app port (`pnpm e2e`).
5. **Visual regression:** the E2E page/theme/viewport matrix compares against CI-generated baselines (`pnpm e2e:visual`; see the [visual testing guide](./visual-testing.md)).

| Command                  | What it runs                                         |
| ------------------------ | ---------------------------------------------------- |
| `pnpm test`              | Unit and integration tests (Node, in-memory PGlite)  |
| `pnpm test:browser`      | Component tests in real Chromium                     |
| `pnpm test:all`          | Both Vitest projects                                 |
| `pnpm test:coverage`     | Unit and browser tests with enforced coverage floors |
| `pnpm coverage:summary`  | Per-area line coverage summary                       |
| `pnpm e2e`               | End-to-end tests with Playwright                     |
| `pnpm e2e:reset`         | Clear the isolated E2E database and saved personas   |
| `pnpm e2e:visual`        | Compare the visual screenshot matrix to baselines    |
| `pnpm e2e:visual:update` | Update visual baselines (CI/Linux only)              |
| `pnpm storybook`         | Component workshop with accessibility checks         |

## Building blocks

- **Factories** `tests/factories/*` — `userFactory`, `orgFactory`, `memberFactory`, `projectFactory`, and `invitationFactory`.
- **`createTestDb()`** — a fresh in-memory Postgres database with all migrations.
- **`createUserWithSession()` / `signIn()`** — real users with real cookies.
- **`buildWorld()`** — two organizations, users for each role, a platform admin, and projects. Use it for permission and tenant-boundary tests.
- **Playwright tests** — browser-based user flows live in `e2e/`.
- **E2E personas** — `ownerPage`, `adminPage`, `memberPage`, and `platformAdminPage` start signed in against the isolated E2E database.

The E2E runner starts its own PGlite database on port 5434 and app on port 3100. Use `pnpm e2e:reset` before a clean run; it removes only E2E database/auth state and preserves the shared `.emails` directory.

Browser component tests use `tests/utils/render.tsx` to provide English or French messages and `tests/utils/browser-mocks.tsx` for localized navigation. Prefer accessible roles and labels, and use `vi.waitFor` or `expect.element` instead of fixed delays.

## Security suites and coverage

`tests/security/idor.test.ts` checks cross-tenant resource isolation; `authz-matrix.test.ts` checks the role/permission matrix; `action-coverage.test.ts` verifies protected Server Actions are registered in the matrix. `src/data/tenant-boundary.test.ts` and `src/data/guard-coverage.test.ts` enforce raw-database import and page-guard boundaries. Extend these alongside any new tenant resource, permission, action, or protected page.

`pnpm test:coverage` enforces repository-wide floors of **68% lines, 67% functions, 67% statements, and 64% branches**. Additional line floors are 70% for account/auth/forms/org components, 74% for `src/data/**`, and 83% for `src/libs/**`. Use `pnpm coverage:summary` to inspect per-area results; add tests rather than lowering the thresholds or excluding changed files.

## Rules

- A new permission, action, or route that touches tenant data should extend the world-based security suites.
- Avoid arbitrary sleeps. Wait for a condition (`expect.poll`, `vi.waitFor`, or Playwright auto-waiting).
- Keep tests deterministic and avoid real network calls.
- Visual baselines must come from CI; do not commit screenshots generated on a local machine.
