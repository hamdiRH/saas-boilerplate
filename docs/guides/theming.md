# Theming and rebranding

## Where things live

| What | Where |
| --- | --- |
| Product name, URL, support email, social links | `.env.local` (`NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`) and `src/config/brand.ts` |
| Colours, radius | `src/styles/theme.css` (OKLCH tokens, light and dark; dark is the default theme) |
| Accent colour | `NEXT_PUBLIC_ACCENT=neutral\|blue\|green` (presets in `theme.css`; `neutral` is the Nexora violet) |
| Logo mark | `src/components/layout/logo.tsx` |
| Favicon, app icon, OG image | `src/app/icon.tsx`, `src/app/apple-icon.tsx`, `src/libs/og.tsx` |
| Copy (hero, features, FAQ, legal, metadata) | `src/locales/*.json` (`{appName}` is filled in automatically) |
| Fonts | Inter (body) and Plus Jakarta Sans (headings) from `@fontsource-variable`, imported in `src/app/[locale]/layout.tsx`; mapped to `font-sans` and `font-heading` in `global.css` |
| Icons | `lucide-react`; wrap them in `IconTile` (`src/components/layout/icon-tile.tsx`) for the tinted rounded squares used in cards and headers |

## The 10-minute rebrand

1. Set the name, URL, support email, and `NEXT_PUBLIC_ACCENT` in `.env.local` — 1 min.
2. Set social links in `src/config/brand.ts` — 1 min.
3. Pick an accent preset or edit `--primary`, `--primary-hover`, `--primary-foreground`, `--brand`, and `--ring` in both modes in `theme.css` — 3 min.
4. Replace the logo mark and app icons — 3 min.
5. Run `pnpm test`; contrast tests flag unreadable colours and `brand.test.ts` finds stale product names — 1 min.
6. Review `/`, `/pricing`, and `/sign-in` in light and dark mode — 1 min. Update localized copy separately, then review refreshed visual baselines.

## Design primitives

- Tokens: `--background`, `--card`, `--field` (input background), `--brand` (accent text and tinted tiles), `--success`, `--info`, `--teal`, `--warning`, `--destructive`, plus `--shadow-glow`, `--surface-sheen` and `--hero-glow` for the glass cards and header glow.
- Utilities in `global.css`: `surface` (glass card), `hero-glow`, `bg-gradient-brand`, `text-gradient-brand`, and the type sizes `text-display`, `text-title` and `text-eyebrow`.
- Shared components: `PageHeader` (optional icon, badge, actions), `StatCard`, `IconTile`, `Logo`.
- Buttons use the gradient `default` variant; `Badge` has `success`, `info`, `warning` and `solid` variants; `Input` has a `search` variant for a leading icon.

## Rules

- Never put a colour literal in a component; use theme tokens such as `bg-primary` and `text-muted-foreground`.
- A new accent needs light and dark token blocks plus coverage in `contrast.test.ts` and `src/libs/env.ts`.
- Keep the product name in `NEXT_PUBLIC_APP_NAME` and use `brand.name` or `{appName}` in application code and messages.
