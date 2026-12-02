# Testing

| Command              | What it runs                                        |
| -------------------- | --------------------------------------------------- |
| `pnpm test`          | Unit and integration tests (Node, in-memory PGlite) |
| `pnpm test:browser`  | Component tests in real Chromium                    |
| `pnpm test:all`      | Both Vitest projects                                |
| `pnpm test:coverage` | Coverage report                                     |
| `pnpm e2e`           | End-to-end tests with Playwright                    |
| `pnpm storybook`     | Component workshop with accessibility checks        |

## Building blocks

- **Factories** `tests/factories/*` — `userFactory`, `orgFactory`, `memberFactory`, `projectFactory`, and `invitationFactory`.
- **`createTestDb()`** — a fresh in-memory Postgres database with all migrations.
- **`createUserWithSession()` / `signIn()`** — real users with real cookies.
- **`buildWorld()`** — two organizations, users for each role, a platform admin, and projects. Use it for permission and tenant-boundary tests.
- **Playwright tests** — browser-based user flows live in `e2e/`.

## Rules

- A new permission, action, or route that touches tenant data should extend the world-based security suites.
- Avoid arbitrary sleeps. Wait for a condition (`expect.poll`, `vi.waitFor`, or Playwright auto-waiting).
- Keep tests deterministic and avoid real network calls.
- Visual baselines must come from CI; do not commit screenshots generated on a local machine.
