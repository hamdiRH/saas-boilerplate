# Search engine optimization

Localized metadata is built by `siteMetadata()` in `src/libs/site-metadata.ts` using `buildMetadata()` from `src/libs/seo.ts`. It supplies the page title and description, canonical URL, locale alternates (`hreflang`), Open Graph and Twitter cards, and the page's indexing policy. Keep titles and descriptions in the `meta` namespace of both locale message files.

## Add or update a public page

1. Add the route to `PUBLIC_PAGES` in `src/config/site.ts` with its path, update frequency, and priority.
2. Add its metadata key to the `PageKey` union in `src/libs/site-metadata.ts` and add translated `meta.<page>.title` and `meta.<page>.description` values in `src/locales/en.json` and `src/locales/fr.json`.
3. Export page metadata through `siteMetadata()` with the matching locale and route path. Reuse the shared helper instead of hand-writing canonical or alternate URLs.
4. Run `pnpm i18n:check` and the SEO/sitemap unit tests: `pnpm test -- src/libs/seo.test.ts src/libs/sitemap.test.ts`.

## Indexing, sitemap, and robots

`SITE_INDEXING` is false by default. When indexing is disabled, `robots.txt` disallows all crawlers and `sitemap.xml` is empty. Enable indexing only after reviewing the deployed public pages. When enabled, the sitemap contains localized public routes and alternates, while `PRIVATE_PREFIXES` in `src/config/site.ts` excludes dashboards, admin pages, APIs, and authentication routes from crawling.

Legal pages remain `noindex` by default through `LEGAL_NOINDEX=true` and are excluded from the sitemap. Set it to false only after legal content has been reviewed. Page-level `noindex` remains available for content that should not be indexed regardless of the site-wide setting.

The locale routes `src/app/[locale]/opengraph-image.tsx` and `twitter-image.tsx` provide generated social preview images. Keep them aligned with the product brand and locale copy.
