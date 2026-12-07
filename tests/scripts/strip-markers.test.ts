import { existsSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { ALL_MODULE_IDS } from '../../scripts/lib/modules';
import { MARKER_FILES, removeMarkedBlocks } from '../../scripts/lib/strip';

it('every marker block in the repository is balanced and belongs to a known module', () => {
  for (const file of MARKER_FILES.filter((name) => existsSync(name))) {
    const source = readFileSync(file, 'utf-8');
    const ids = new Set(
      (source.match(/@strip:[a-z-]+:(?:start|end)/gu) ?? []).map((tag) => tag.split(':')[1] ?? ''),
    );
    for (const id of ids) {
      expect(ALL_MODULE_IDS, `${file}: unknown module "${id}"`).toContain(id);
      expect(() => removeMarkedBlocks(source, id), file).not.toThrow();
    }
  }
});
