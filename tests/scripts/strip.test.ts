import { describe, expect, it } from 'vitest';

import type { ModuleDef } from '../../scripts/lib/modules';
import {
  removeFromPackageJson,
  removeMarkedBlocks,
  removeModuleFrom,
} from '../../scripts/lib/strip';
import type { Fs } from '../../scripts/lib/strip';

const within = (name: string, target: string) =>
  name === target || name.startsWith(target.endsWith('/') ? target : `${target}/`);

function memoryFs(initial: Record<string, string>): Fs & { files: Map<string, string> } {
  const files = new Map(Object.entries(initial));
  return {
    files,
    exists: (file) => [...files.keys()].some((name) => within(name, file)),
    read: (file) => files.get(file) ?? '',
    write: (file, content) => {
      files.set(file, content);
    },
    remove: (target) => {
      for (const name of files.keys()) {
        if (within(name, target)) {
          files.delete(name);
        }
      }
    },
    walk: (dir) => [...files.keys()].filter((name) => name.startsWith(`${dir}/`)),
  };
}

const startFiles = () =>
  memoryFs({
    'src/demo.ts': 'x',
    'demo-dir/a.ts': 'x',
    'src/Button.stories.tsx': 'x',
    'src/Keep.tsx': 'x',
    'src/libs/Demo.ts': 'real implementation',
    'next.config.ts': 'a\n// @strip:demo:start\nwithDemo()\n// @strip:demo:end\n',
    'package.json': JSON.stringify({ dependencies: { 'demo-sdk': '1', react: '19' } }),
  });

describe('removeMarkedBlocks', () => {
  it('removes // and # blocks for that module only', () => {
    const ts = [
      'keep 1',
      '// @strip:sentry:start',
      'import sentry',
      '// @strip:sentry:end',
      '// @strip:posthog:start',
      'posthog',
      '// @strip:posthog:end',
      'keep 2',
    ].join('\n');
    expect(removeMarkedBlocks(ts, 'sentry')).toBe(
      ['keep 1', '// @strip:posthog:start', 'posthog', '// @strip:posthog:end', 'keep 2'].join(
        '\n',
      ),
    );

    const env = 'A=1\n# @strip:sentry:start\nDSN=\n# @strip:sentry:end\nB=2';
    expect(removeMarkedBlocks(env, 'sentry')).toBe('A=1\nB=2');
  });

  it('refuses an unbalanced block instead of deleting the rest of the file', () => {
    expect(() => removeMarkedBlocks('a\n// @strip:x:start\nb', 'x')).toThrow(/Unbalanced/u);
  });

  it('is idempotent', () => {
    const once = removeMarkedBlocks('a\n# @strip:x:start\nb\n# @strip:x:end\nc', 'x');
    expect(removeMarkedBlocks(once, 'x')).toBe(once);
  });
});

describe('removeFromPackageJson', () => {
  const def: ModuleDef = {
    id: 'm',
    description: '',
    delete: [],
    dependencies: ['foo'],
    dependencyPrefixes: ['@bar/'],
    scripts: ['go'],
  };

  it('drops exact names, prefixes and scripts, keeps the rest', () => {
    const out = JSON.parse(
      removeFromPackageJson(
        JSON.stringify({
          dependencies: { foo: '1', keep: '1' },
          devDependencies: { '@bar/a': '1', '@baz/b': '1' },
          scripts: { go: 'x', stay: 'y' },
        }),
        def,
      ),
    );
    expect(out).toEqual({
      dependencies: { keep: '1' },
      devDependencies: { '@baz/b': '1' },
      scripts: { stay: 'y' },
    });
  });
});

describe('removeModuleFrom', () => {
  const def: ModuleDef = {
    id: 'demo',
    description: '',
    delete: ['src/demo.ts', 'demo-dir/'],
    deleteMatching: [{ dir: 'src', suffix: '.stories.tsx' }],
    stubs: { 'src/libs/Demo.ts': 'export const noop = () => {};\n' },
    append: { 'next.config.ts': 'export default config;\n' },
    replace: { 'src/Keep.tsx': [['x', 'y']] },
    dependencies: ['demo-sdk'],
  };
  it('deletes, stubs, strips markers, appends the fallback and cleans package.json', () => {
    const fs = startFiles();
    removeModuleFrom(fs, def, () => {});

    expect([...fs.files.keys()].toSorted()).toEqual([
      'next.config.ts',
      'package.json',
      'src/Keep.tsx',
      'src/libs/Demo.ts',
    ]);
    expect(fs.files.get('src/libs/Demo.ts')).toBe('export const noop = () => {};\n');
    expect(fs.files.get('src/Keep.tsx')).toBe('y');
    expect(fs.files.get('next.config.ts')).toBe('a\nexport default config;\n');
    expect(JSON.parse(fs.files.get('package.json') ?? '{}').dependencies).toEqual({ react: '19' });
  });

  it('running it twice changes nothing more', () => {
    const fs = startFiles();
    removeModuleFrom(fs, def, () => {});
    const snapshot = JSON.stringify([...fs.files]);
    removeModuleFrom(fs, def, () => {});
    expect(JSON.stringify([...fs.files])).toBe(snapshot);
  });
});
