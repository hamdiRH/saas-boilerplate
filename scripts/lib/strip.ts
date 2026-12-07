import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { MODULES } from './modules';
import type { ModuleDef } from './modules';

export { ALL_MODULE_IDS } from './modules';

export interface Fs {
  exists: (file: string) => boolean;
  read: (file: string) => string;
  write: (file: string, content: string) => void;
  remove: (target: string) => void;
  walk: (dir: string) => string[];
}

export const MARKER_FILES = [
  'next.config.ts',
  '.env.example',
  'knip.config.ts',
  '.github/workflows/ci.yml',
  '.github/workflows/deploy.yml',
];

const escapeId = (id: string) => id.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

export function removeMarkedBlocks(source: string, id: string): string {
  const escaped = escapeId(id);
  const start = new RegExp(String.raw`^[ \t]*(?://|#)\s*@strip:${escaped}:start\b.*$`, 'u');
  const end = new RegExp(String.raw`^[ \t]*(?://|#)\s*@strip:${escaped}:end\b.*$`, 'u');

  const kept: string[] = [];
  let inside = false;
  for (const line of source.split('\n')) {
    if (!inside && start.test(line)) {
      inside = true;
    } else if (inside) {
      if (end.test(line)) {
        inside = false;
      }
    } else {
      kept.push(line);
    }
  }
  if (inside) {
    throw new Error(`Unbalanced marker: @strip:${id}:start without @strip:${id}:end`);
  }
  return kept.join('\n');
}

const filterKeys = (section: Record<string, unknown>, drop: (name: string) => boolean) =>
  Object.fromEntries(Object.entries(section).filter(([name]) => !drop(name)));

export function removeFromPackageJson(text: string, def: ModuleDef): string {
  const json = JSON.parse(text);
  const dropDependency = (name: string) =>
    (def.dependencies ?? []).includes(name) ||
    (def.dependencyPrefixes ?? []).some((prefix) => name.startsWith(prefix));
  const dropScript = (name: string) => (def.scripts ?? []).includes(name);
  for (const section of ['dependencies', 'devDependencies'] as const) {
    if (json[section]) {
      json[section] = filterKeys(json[section], dropDependency);
    }
  }
  if (json.scripts) {
    json.scripts = filterKeys(json.scripts, dropScript);
  }
  return `${JSON.stringify(json, null, 2)}\n`;
}

type Log = (message: string) => void;

function deleteFiles(fs: Fs, def: ModuleDef, log: Log): void {
  for (const target of def.delete) {
    if (fs.exists(target)) {
      fs.remove(target);
      log(`  delete ${target}`);
    }
  }
  for (const { dir, suffix } of def.deleteMatching ?? []) {
    if (fs.exists(dir)) {
      for (const file of fs.walk(dir).filter((name) => name.endsWith(suffix))) {
        fs.remove(file);
        log(`  delete ${file}`);
      }
    }
  }
}

function writeStubs(fs: Fs, def: ModuleDef, log: Log): void {
  for (const [file, content] of Object.entries(def.stubs ?? {})) {
    if (fs.exists(file) && fs.read(file) !== content) {
      fs.write(file, content);
      log(`  stub ${file}`);
    }
  }
}

function editFile(fs: Fs, file: string, change: (text: string) => string, log: Log): void {
  if (!fs.exists(file)) {
    return;
  }
  const before = fs.read(file);
  const after = change(before);
  if (after !== before) {
    fs.write(file, after);
    log(`  edit ${file}`);
  }
}

function replaceText(text: string, pairs: [from: string, to: string][]): string {
  let result = text;
  for (const [from, to] of pairs) {
    result = result.replace(from, to);
  }
  return result;
}

export function removeModuleFrom(fs: Fs, def: ModuleDef, log: Log): void {
  deleteFiles(fs, def, log);
  writeStubs(fs, def, log);
  for (const file of MARKER_FILES) {
    editFile(
      fs,
      file,
      (text) => {
        const stripped = removeMarkedBlocks(text, def.id);
        return stripped === text
          ? text
          : `${stripped.replace(/\n*$/u, '\n')}${def.append?.[file] ?? ''}`;
      },
      log,
    );
  }
  for (const [file, pairs] of Object.entries(def.replace ?? {})) {
    editFile(fs, file, (text) => replaceText(text, pairs), log);
  }
  editFile(fs, 'package.json', (text) => removeFromPackageJson(text, def), log);
}

function walkDir(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walkDir(full) : [full.split(path.sep).join('/')];
  });
}

const realFs = (dryRun: boolean): Fs => ({
  exists: existsSync,
  read: (file) => readFileSync(file, 'utf-8'),
  write: (file, content) => {
    if (!dryRun) {
      writeFileSync(file, content);
    }
  },
  remove: (target) => {
    if (!dryRun) {
      rmSync(target, { recursive: true, force: true });
    }
  },
  walk: walkDir,
});

export function removeModules(
  ids: string[],
  { dryRun, log }: { dryRun: boolean; log: (message: string) => void },
): void {
  const defs: ModuleDef[] = [];
  const unknown: string[] = [];
  for (const id of ids) {
    const def = MODULES.find((candidate) => candidate.id === id);
    if (def) {
      defs.push(def);
    } else {
      unknown.push(id);
    }
  }
  if (unknown.length > 0) {
    throw new Error(
      `Unknown module(s): ${unknown.join(', ')}. Available: ${MODULES.map((def) => def.id).join(', ')}`,
    );
  }

  for (const def of defs) {
    log(`${dryRun ? 'would remove' : 'removing'} module "${def.id}"`);
    removeModuleFrom(realFs(dryRun), def, log);
  }
}
