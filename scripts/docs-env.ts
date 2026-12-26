import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import * as ts from 'typescript/ast';
import { API } from 'typescript/sync';

import { ENV_METADATA } from './env-metadata';

export interface EnvRow {
  name: string;
  scope: 'server' | 'client';
  required: boolean;
  defaultValue: string | undefined;
}

const START = '<!-- env:start -->';
const END = '<!-- env:end -->';

export function parseEnvSchema(file: ts.SourceFile): EnvRow[] {
  const rows: EnvRow[] = [];

  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'createEnv') {
      const [config] = node.arguments;
      if (config && ts.isObjectLiteralExpression(config)) {
        for (const property of config.properties) {
          if (!ts.isPropertyAssignment(property)) {
            continue;
          }
          const scope = property.name.getText(file);
          if (
            (scope !== 'server' && scope !== 'client') ||
            !ts.isObjectLiteralExpression(property.initializer)
          ) {
            continue;
          }

          for (const entry of property.initializer.properties) {
            if (!ts.isPropertyAssignment(entry)) {
              continue;
            }
            const text = entry.initializer.getText(file);
            const getArgument = (pattern: RegExp) => {
              const call = pattern.exec(text)?.[0];
              return call?.slice(call.indexOf('(') + 1, -1).trim();
            };
            const defaultValue =
              getArgument(/\.default\([^)]*\)/u) ?? getArgument(/^flag\([^)]*\)/u);
            rows.push({
              name: entry.name.getText(file),
              scope,
              required: !/\.optional\(\)|\.default\(|^flag\(/u.test(text),
              defaultValue,
            });
          }
        }
      }
    }
    node.forEachChild(visit);
  };
  visit(file);
  return rows;
}

export function loadEnvRows(): EnvRow[] {
  const api = new API({ cwd: process.cwd() });
  let snapshot: ReturnType<API['createSnapshot']> | undefined;
  try {
    snapshot = api.createSnapshot({ openProjects: ['tsconfig.json'] });
    const source = snapshot
      .getConfiguredProject('tsconfig.json')
      ?.program.getSourceFile('src/libs/env.ts');
    if (!source) {
      throw new Error('Could not parse src/libs/env.ts from tsconfig.json');
    }
    return parseEnvSchema(source);
  } finally {
    snapshot?.dispose();
    api.close();
  }
}

export function renderTables(rows: EnvRow[]): string {
  const groups = new Map<string, string[]>();
  for (const row of rows.toSorted((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const meta = ENV_METADATA[row.name];
    if (!meta) {
      throw new Error(`Missing environment metadata for ${row.name}`);
    }
    const defaultValue = row.defaultValue ? `\`${row.defaultValue}\`` : '—';
    const line = `| \`${row.name}\` | ${row.scope} | ${row.required ? '**yes**' : 'no'} | ${defaultValue} | ${meta.description} | ${meta.obtain ?? '—'} |`;
    groups.set(meta.group, [...(groups.get(meta.group) ?? []), line]);
  }

  const groupOrder = [...new Set(Object.values(ENV_METADATA).map(({ group }) => group))];
  return groupOrder
    .flatMap((group) => {
      const lines = groups.get(group);
      return lines
        ? [
            `### ${group}\n\n| Variable | Scope | Required | Default | What it does | Where to get it |\n| --- | --- | --- | --- | --- | --- |\n${lines.join('\n')}`,
          ]
        : [];
    })
    .join('\n\n');
}

export function missingDescriptions(rows: EnvRow[]): string[] {
  return rows.map((row) => row.name).filter((name) => !ENV_METADATA[name]);
}

function replaceBlock(document: string, body: string): string {
  const pattern = new RegExp(`${START}[\\s\\S]*?${END}`, 'u');
  if (!pattern.test(document)) {
    throw new Error(`docs/guides/environment.md needs the markers ${START} … ${END}`);
  }
  return document.replace(pattern, `${START}\n\n${body}\n\n${END}`);
}

function main() {
  const rows = loadEnvRows();
  const missing = missingDescriptions(rows);
  if (missing.length > 0) {
    throw new Error(
      `No environment descriptions for: ${missing.join(', ')}. Add them to scripts/env-metadata.ts.`,
    );
  }

  const stale = Object.keys(ENV_METADATA).filter((name) => !rows.some((row) => row.name === name));
  if (stale.length > 0) {
    console.warn(`Described but not in src/libs/env.ts: ${stale.join(', ')}`);
  }

  const path = 'docs/guides/environment.md';
  const current = readFileSync(path, 'utf-8');
  const next = replaceBlock(current, renderTables(rows));
  if (process.argv.includes('--check')) {
    if (current !== next) {
      throw new Error('docs/guides/environment.md is out of date. Run: pnpm docs:env');
    }
    console.log(`Environment reference is current (${rows.length} variables).`);
    return;
  }
  writeFileSync(path, next);
  console.log(`Updated environment reference (${rows.length} variables).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
