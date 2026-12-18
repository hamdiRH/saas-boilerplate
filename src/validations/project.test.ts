import { describe, expect, it } from 'vitest';

import { projectListQuerySchema, projectSchema } from './project';

describe('projectSchema', () => {
  it('trims valid fields and accepts supported status values', () => {
    expect(
      projectSchema.parse({
        description: '  Project notes  ',
        name: '  Website  ',
        status: 'archived',
      }),
    ).toEqual({ description: 'Project notes', name: 'Website', status: 'archived' });
  });

  it('rejects blank names and overlong descriptions', () => {
    expect(
      projectSchema.safeParse({ description: '', name: '   ', status: 'active' }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        description: 'x'.repeat(501),
        name: 'Website',
        status: 'active',
      }).success,
    ).toBe(false);
  });
});

describe('projectListQuerySchema', () => {
  it('accepts a status filter and a view mode', () => {
    expect(projectListQuerySchema.parse({ status: 'archived', view: 'grid' })).toEqual({
      status: 'archived',
      view: 'grid',
    });
  });

  it('normalizes search text and parses a positive page number', () => {
    expect(projectListQuerySchema.parse({ page: '2', q: '  plans  ' })).toEqual({
      page: 2,
      q: 'plans',
    });
  });

  it('rejects repeated, oversized, and invalid page query values', () => {
    expect(projectListQuerySchema.safeParse({ q: ['one', 'two'] }).success).toBe(false);
    expect(projectListQuerySchema.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
    expect(projectListQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(projectListQuerySchema.safeParse({ status: 'deleted' }).success).toBe(false);
    expect(projectListQuerySchema.safeParse({ view: 'table' }).success).toBe(false);
  });
});
