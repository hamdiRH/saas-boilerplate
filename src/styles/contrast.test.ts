import { existsSync, readFileSync } from 'node:fs';

import { parse, wcagContrast } from 'culori';
import { describe, expect, it } from 'vitest';

const css = ['src/styles/global.css', 'src/styles/theme.css']
  .filter(existsSync)
  .map((file) => readFileSync(file, 'utf-8'))
  .join('\n');

function block(selector: string): Record<string, string> {
  const escaped = selector.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const tokens: Record<string, string> = {};
  for (const [matchedBlock] of css.matchAll(
    new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{[^}]*\\}`, 'gu'),
  )) {
    if (!matchedBlock) {
      continue;
    }

    const body = matchedBlock.slice(matchedBlock.indexOf('{') + 1, -1);
    for (const [declaration] of body.matchAll(/--[\w-]+\s*:\s*[^;]+;/gu)) {
      if (!declaration) {
        continue;
      }

      const separator = declaration.indexOf(':');
      const name = declaration.slice(2, separator).trim();
      const value = declaration.slice(separator + 1, -1).trim();
      if (name && value) {
        tokens[name] = value;
      }
    }
  }
  return tokens;
}

const root = block(':root');
const dark = block('.dark');
const accents = ['blue', 'green'] as const;

const contexts: { name: string; tokens: Record<string, string> }[] = [
  { name: 'light', tokens: root },
  { name: 'dark', tokens: { ...root, ...dark } },
  ...accents.flatMap((accent) => {
    const light = block(`:root[data-accent='${accent}']`);
    const night = block(`.dark[data-accent='${accent}']`);
    if (Object.keys(light).length === 0 || Object.keys(night).length === 0) {
      throw new Error(`Missing light or dark tokens for the ${accent} accent`);
    }

    return [
      { name: `light + ${accent}`, tokens: { ...root, ...light } },
      { name: `dark + ${accent}`, tokens: { ...root, ...dark, ...light, ...night } },
    ];
  }),
];

const pairs: [string, string, number][] = [
  ['foreground', 'background', 4.5],
  ['card-foreground', 'card', 4.5],
  ['popover-foreground', 'popover', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['muted-foreground', 'muted', 4.5],
  ['accent-foreground', 'accent', 4.5],
  ['destructive', 'background', 4.5],
  ['ring', 'background', 3],
  ['input', 'background', 3],
];

describe.each(contexts)('contrast · $name', ({ tokens }) => {
  it.each(pairs)('%s on %s ≥ %f:1', (foreground, background, minimum) => {
    const fg = tokens[foreground] ? parse(tokens[foreground]) : undefined;
    const bg = tokens[background] ? parse(tokens[background]) : undefined;
    if (!fg || !bg) {
      throw new Error(`--${foreground} or --${background} is missing or not a plain colour`);
    }

    expect(wcagContrast(fg, bg)).toBeGreaterThanOrEqual(minimum);
  });
});
