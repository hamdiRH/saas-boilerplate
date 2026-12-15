# Database

PostgreSQL only (v1.0). Drizzle ORM; the schema lives in `src/db/schema/`, migrations in `drizzle/`.

## Environments

| Env | Database | Connection |
| --- | --- | --- |
| Local dev | PGlite (embedded Postgres) served by `pnpm db:server` on port 5433 | `DATABASE_URL` empty |
| Tests | PGlite in memory, one per test file | `tests/utils/test-db.ts` |
| Production / previews | Neon | `DATABASE_URL` = **pooled** URL; `DATABASE_URL_UNPOOLED` = **direct** URL (migrations) |

## Neon connection strings

- Runtime (serverless functions): the **pooled** host (contains `-pooler`) with `?sslmode=verify-full`.
- Migrations: the **direct** host — pooled connections are not suitable for DDL.

## Local database (PGlite)

`pnpm dev` runs two processes: the embedded Postgres (`pnpm db:server`, port 5433) and Next.js. Data lives in `./local.db` (git-ignored). Initialize with `pnpm db:migrate`; use `pnpm db:seed` for local demo data. `pnpm db:seed:full` adds the complete test data set (extra users, roles, organizations, invitations, sessions, audit entries); see the [manual test checklist](./manual-test-checklist.md). Reset with `pnpm db:reset`.

Run the pieces separately when debugging: `pnpm db:server` in one tab, `pnpm dev:web` in another.

### Known limits

- PGlite serves **one connection at a time**. The app pool is capped at 1 short-lived connection so `pnpm db:studio` and scripts can connect while the app is idle.
- If you see `ECONNREFUSED`, the db server isn't running.
- If `local.db` is corrupted (e.g. the process was force-killed) delete the folder and restart.

### Fallback: Docker Postgres

Use the [Docker development stack](./docker.md#local-development) to run Next.js with PostgreSQL instead of PGlite.

## Migration workflow

```bash
# Edit src/db/schema/ first.
pnpm db:generate
# Review the generated SQL in drizzle/ before applying it.
pnpm db:migrate
pnpm db:check
```

### Expand/contract

Each migration must work with both the currently deployed code and code restored during rollback.

| Change | Safe sequence |
| --- | --- |
| Add a column | Add it nullable or with a safe default; deploy code that writes it; backfill; make it required in a later release. |
| Rename or remove a column | Add the replacement; dual-write; switch reads; deploy; remove the old column in a later release. |
| Add a `NOT NULL` constraint | Backfill existing rows first; add the constraint in a later migration. |
| Drop a table | Stop using it and deploy; drop it in a subsequent release. |

Do not combine a destructive schema change with the release that stops using the old schema.

SQLite and MySQL are **not supported in v1.0**. Schema types, the append-only audit trigger, local PGlite tooling, and migrations all target PostgreSQL. Supporting another dialect requires deliberate changes across each of those layers and a separate migration strategy.

After adding or removing a Better Auth plugin, run `pnpm auth:schema`, copy new tables and columns into `src/db/schema/auth.ts` (using the project helpers and indexes), then run `pnpm db:generate` and commit the migration.
