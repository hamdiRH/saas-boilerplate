// Usage:  pnpm build && pnpm bundle:size            → compare with bundle-budget.json (fails if > +10 %)
//         pnpm build && pnpm bundle:size --write    → record the current size as the new budget
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const STATIC_DIR = '.next/static';
const BUDGET_FILE = 'bundle-budget.json';
const TOLERANCE = 0.1;

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      yield* walk(full);
    } else {
      yield full;
    }
  }
}

function measure() {
  if (!existsSync(STATIC_DIR)) {
    console.error('❌ .next/static not found — run `pnpm build` first.');
    process.exit(1);
  }
  const totals = { js: 0, css: 0 };
  for (const file of walk(STATIC_DIR)) {
    if (!/\.(?:js|css)$/u.test(file)) {
      continue;
    }
    totals[file.endsWith('.js') ? 'js' : 'css'] += gzipSync(readFileSync(file)).length;
  }
  return totals;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const current = measure();
console.log(`Current (gzip): JS ${kb(current.js)} · CSS ${kb(current.css)}`);

if (process.argv.includes('--write')) {
  writeFileSync(
    BUDGET_FILE,
    `${JSON.stringify({ ...current, measuredAt: new Date().toISOString() }, null, 2)}\n`,
  );
  console.log(`✅ Budget written to ${BUDGET_FILE}`);
  process.exit(0);
}

if (!existsSync(BUDGET_FILE)) {
  console.error(`❌ No ${BUDGET_FILE}. Create it with: pnpm bundle:size --write`);
  process.exit(1);
}

const budget = JSON.parse(readFileSync(BUDGET_FILE, 'utf-8'));
let failed = false;
for (const key of ['js', 'css']) {
  const limit = budget[key] * (1 + TOLERANCE);
  const delta = ((current[key] / budget[key] - 1) * 100).toFixed(1);
  const ok = current[key] <= limit;
  console.log(
    `${ok ? '✅' : '❌'} ${key.toUpperCase()}: ${kb(current[key])} vs budget ${kb(budget[key])} (${delta >= 0 ? '+' : ''}${delta} %)`,
  );
  if (!ok) {
    failed = true;
  }
}
if (failed) {
  console.error(
    '\nThe bundle grew by more than 10 %. Find out why (pnpm analyze) — or, if intended, run `pnpm bundle:size --write` and explain it in the PR.',
  );
  process.exit(1);
}
