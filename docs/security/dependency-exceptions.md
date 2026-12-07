# Dependency exceptions

Each ignored advisory needs: id, package, why it does not apply here, who accepted it, and an expiry date. Add the id to `pnpm.auditConfig.ignoreGhsas` in `package.json` only together with a row here.

| Advisory | Package | Why it doesn't apply | Accepted by | Review by |
| -------- | ------- | -------------------- | ----------- | --------- |

Licence exceptions live in `license-exceptions.json` (one reason per package), checked by `pnpm licenses:check`.

## Known findings below the audit threshold

`pnpm audit:prod` fails on high and critical only. At the time of writing it reports two **moderate** `minimatch` advisories (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), reached through `shadcn > ts-morph > @ts-morph/common`. `shadcn` is a command-line scaffolding tool that is listed under `dependencies`; moving it to `devDependencies` would take it out of the production audit and licence scope (a dependency change: decide deliberately).
