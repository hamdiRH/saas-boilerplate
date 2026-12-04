import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { AuthenticationError, ConflictError, ValidationError } from '@/libs/errors';

import { createAction } from './action';

const logError = vi.hoisted(() => vi.fn());
const reportError = vi.hoisted(() => vi.fn());
const flushLogs = vi.hoisted(() => vi.fn());
const runInBackground = vi.hoisted(() => vi.fn());
vi.mock('@/libs/logger', () => ({ flushLogs, getLogger: () => ({ error: logError }) }));
vi.mock('@/libs/sentry', () => ({ reportError }));
vi.mock('@/utils/background', () => ({ runInBackground }));

const schema = z.object({ email: z.email({ message: 'validation.email' }) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe('createAction', () => {
  it('returns data for valid input', async () => {
    const action = createAction(schema, ({ email }) => ({ echoed: email }));

    expect(await action({ email: 'a@b.co' })).toEqual({ data: { echoed: 'a@b.co' }, ok: true });
  });

  it('schedules a log flush after action execution', async () => {
    const action = createAction(schema, ({ email }) => email);

    await action({ email: 'a@b.co' });

    expect(runInBackground).toHaveBeenCalledWith(flushLogs);
  });

  it('returns translated-key field errors for invalid input and never runs the handler', async () => {
    let called = false;
    const action = createAction(schema, () => {
      called = true;
    });

    const result = await action({ email: 'nope' });

    expect(called).toBe(false);
    expect(result).toMatchObject({
      error: { code: 'VALIDATION_ERROR', fieldErrors: { email: ['validation.email'] } },
      ok: false,
    });
  });

  it('forwards field errors thrown as ValidationError', async () => {
    const action = createAction(schema, () => {
      throw new ValidationError({
        fieldErrors: { currentPassword: ['auth.errors.wrongPassword'] },
      });
    });
    expect(await action({ email: 'a@b.co' })).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: { currentPassword: ['auth.errors.wrongPassword'] },
        messageKey: 'errors.validation',
      },
      ok: false,
    });
  });

  it('maps AppError to its code and message key', async () => {
    const action = createAction(schema, () => {
      throw new ConflictError();
    });
    expect(await action({ email: 'a@b.co' })).toEqual({
      error: { code: 'CONFLICT', messageKey: 'errors.conflict' },
      ok: false,
    });
    expect(reportError).not.toHaveBeenCalled();
  });

  it('hides unknown errors behind INTERNAL', async () => {
    const error = new Error('secret db detail');
    const action = createAction(schema, () => {
      throw error;
    });
    const result = await action({ email: 'a@b.co' });

    expect(result).toEqual({
      error: { code: 'INTERNAL', messageKey: 'errors.internal' },
      ok: false,
    });
    expect(JSON.stringify(result)).not.toContain('secret db detail');
    expect(logError).toHaveBeenCalledWith('Unhandled error in server action', {
      error,
    });
    expect(reportError).toHaveBeenCalledWith(error);
  });

  it('runs the guard before validation, so anonymous callers never see schema errors', async () => {
    let called = false;
    const action = createAction(
      schema,
      () => {
        called = true;
      },
      {
        guard: () => {
          throw new AuthenticationError();
        },
      },
    );

    const result = await action({ email: 'not-an-email' });

    expect(called).toBe(false);
    expect(result).toMatchObject({ error: { code: 'UNAUTHENTICATED' }, ok: false });
    expect(JSON.stringify(result)).not.toContain('validation.email');
  });
});
