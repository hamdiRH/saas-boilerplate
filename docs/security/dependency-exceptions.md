# Dependency exceptions

Each ignored advisory needs: id, package, why it does not apply here, who accepted it, and an expiry date. Add the id to `pnpm.auditConfig.ignoreGhsas` in `package.json` only together with a row here.

| Advisory | Package | Why it doesn't apply | Accepted by | Review by |
| -------- | ------- | -------------------- | ----------- | --------- |

Licence exceptions live in `license-exceptions.json` (one reason per package), checked by `pnpm licenses:check`.

## Overrides that exist only for security

`pnpm-workspace.yaml` overrides force patched versions of transitive dev tooling that has not published its own fix. Remove an override once the parent package depends on a patched version (`pnpm why <package>` shows who pulls it in).

| Override | Advisories | Pulled in by |
| --- | --- | --- |
| `esbuild@<0.25.0` to 0.25.12 | GHSA-67mh-4wv8-2f99 | `drizzle-kit` (legacy `@esbuild-kit` loader) |
| `glob@>=13.0.0 <14.0.6` to 14.0.7 | GHSA-c6wh-w8c3-cv3g, GHSA-qxr8-q827-836c | `@lingual/i18n-check` |
| `minimatch@>=10.0.0 <11.0.8` to 11.0.10 | GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249 | `shadcn` (`ts-morph`) |
| `commitizen@<6.0.0` to 6.0.0 | removes `glob@7` (GHSA-c6wh-w8c3-cv3g) | `cz-conventional-changelog` |
| `rimraf@<4.0.0` to 6.1.4 | removes `glob@7` | `chrome-launcher` (`@lhci/cli`) |

`engine.io` and both `ws` lines were fixed by upgrading `react-email`, `@next/bundle-analyzer` and `shadcn` to their current releases.
