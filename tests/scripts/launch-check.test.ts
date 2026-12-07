import { describe, expect, it } from 'vitest';

import { isHealthy } from '../../scripts/launch-check';

describe('isHealthy', () => {
  it('accepts only a JSON body with status ok', () => {
    expect(isHealthy('{"status":"ok","db":"ok","version":"1.0.0"}')).toBe(true);
    expect(isHealthy('{"status":"error"}')).toBe(false);
    expect(isHealthy('<html>502</html>')).toBe(false);
  });
});
