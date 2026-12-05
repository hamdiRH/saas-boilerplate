import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const files = (readdirSync('src', { recursive: true }) as string[])
  .map((file) => path.join('src', file))
  .filter(
    (file) =>
      file.endsWith('.tsx') &&
      !/\.(?:test|stories)\.tsx$/u.test(file) &&
      !file.includes(path.join('components', 'ui')),
  );

const PHYSICAL: [RegExp, string][] = [
  [/(?<![\w-])-?(?:ml|mr|pl|pr)-(?:\d|\[|px|auto)/u, 'ml/mr/pl/pr → ms/me/ps/pe'],
  [/(?<![\w-])text-(?:left|right)(?![\w-])/u, 'text-left/right → text-start/end'],
  [/(?<![\w-])-?(?:left|right)-(?:\d|\[|px|auto|full|1\/2)/u, 'left-/right- → start-/end-'],
  [/(?<![\w-])border-(?:l|r)(?:-|(?![\w]))/u, 'border-l/r → border-s/e'],
  [/(?<![\w-])rounded-(?:l|r|tl|tr|bl|br)(?:-|(?![\w]))/u, 'rounded-l/r → rounded-s/e'],
  [/(?<![\w-])float-(?:left|right)/u, 'float-left/right → float-start/end'],
];

const DIRECTIONAL_ICON = /<(?:ChevronRight|ChevronLeft|ArrowRight|ArrowLeft)\b(?![^>]*rtl:)/u;
const ARROW_CHARACTERS = /[←→]/u;

describe('logical properties only (add `rtl-ok` on a line to allow a deliberate exception)', () => {
  it('uses logical margin, padding, position, border, radius, and float utilities', () => {
    const offenders: string[] = [];
    for (const file of files) {
      for (const [index, line] of readFileSync(file, 'utf-8').split('\n').entries()) {
        if (line.includes('rtl-ok')) {
          continue;
        }
        for (const [pattern, hint] of PHYSICAL) {
          if (pattern.test(line)) {
            offenders.push(`${file}:${index + 1}  ${hint}\n    ${line.trim()}`);
          }
        }
      }
    }
    expect(offenders, `\n${offenders.join('\n')}`).toEqual([]);
  });

  it('mirrors directional icons in RTL and does not hard-code arrow characters', () => {
    const offenders: string[] = [];
    for (const file of files) {
      for (const [index, line] of readFileSync(file, 'utf-8').split('\n').entries()) {
        if (line.includes('rtl-ok')) {
          continue;
        }
        if (DIRECTIONAL_ICON.test(line)) {
          offenders.push(`${file}:${index + 1}  add className="rtl:rotate-180"`);
        }
        if (ARROW_CHARACTERS.test(line)) {
          offenders.push(`${file}:${index + 1}  use an icon with rtl:rotate-180 instead of ← →`);
        }
      }
    }
    expect(offenders, `\n${offenders.join('\n')}`).toEqual([]);
  });
});
