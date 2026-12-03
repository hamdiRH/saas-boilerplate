// Compares the tables/columns Better Auth GENERATES for our config with the ones we defined.
// Names are normalised (case and underscores ignored). Advisory: it reports, a human decides.
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const OUTPUT_DIR = mkdtempSync(path.join(tmpdir(), 'auth-schema-check-'));
const OUT = path.join(OUTPUT_DIR, 'auth.generated.ts');
const CONFIG = path.join('src', 'libs', `.auth-schema-check-${process.pid}.ts`);
const normalise = (value) => value.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');

function parse(source) {
  const tables = new Map();
  for (const match of source.matchAll(
    /pgTable\(\s*["'`](?<table>[^"'`]+)["'`]\s*,\s*\{(?<body>[\s\S]*?)\n\s*\}\s*[,)]/gu,
  )) {
    const columns = [
      ...match.groups.body.matchAll(
        /(?:text|boolean|timestamp|integer|bigint|jsonb|tz)\(\s*["'`](?<column>[^"'`]+)["'`]/gu,
      ),
    ].map((column) => normalise(column.groups.column));
    tables.set(normalise(match.groups.table), new Set(columns));
  }
  return tables;
}

// 🔍 flags (-y to skip the overwrite prompt) follow the current CLI
let generated;
try {
  const authConfig = readFileSync('src/libs/auth.ts', 'utf-8');
  const cliConfig = authConfig.replace(/^import ['"]server-only['"];\r?\n/u, '');
  if (cliConfig === authConfig) {
    throw new Error('Could not remove the server-only marker from the temporary auth config.');
  }
  writeFileSync(CONFIG, cliConfig);

  execSync(`pnpm dlx @better-auth/cli@latest generate --config "${CONFIG}" --output "${OUT}" -y`, {
    stdio: 'inherit',
  });
  generated = parse(readFileSync(OUT, 'utf-8'));
} finally {
  rmSync(CONFIG, { force: true });
  rmSync(OUTPUT_DIR, { force: true, recursive: true });
}

const ours = parse(readFileSync('src/db/schema/auth.ts', 'utf-8'));

const problems = [];
for (const [table, columns] of generated) {
  const mine = ours.get(table);
  if (!mine) {
    problems.push(`Missing table: ${table}`);
    continue;
  }
  for (const column of columns) {
    if (!mine.has(column)) {
      problems.push(`Missing column: ${table}.${column}`);
    }
  }
}

if (problems.length > 0) {
  console.error(`❌ Our schema is behind Better Auth's:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('✅ Our schema covers everything Better Auth generates.');
