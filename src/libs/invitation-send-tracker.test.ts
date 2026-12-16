import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { takeInvitationSend, trackInvitationSend } from './invitation-send-tracker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it('hands back the tracked send once and returns the same promise', () => {
  const send = Promise.resolve();
  expect(trackInvitationSend('inv-1', send)).toBe(send);
  expect(takeInvitationSend('inv-1')).toBe(send);
  expect(takeInvitationSend('inv-1')).toBeUndefined();
});

it('exposes a rejected send so the caller can surface the failure', async () => {
  const send = Promise.reject(new Error('provider down'));
  trackInvitationSend('inv-2', send);
  await expect(takeInvitationSend('inv-2')).rejects.toThrow('provider down');
});

it('forgets sends nobody collected', () => {
  trackInvitationSend('inv-3', Promise.resolve());
  vi.advanceTimersByTime(30_001);
  expect(takeInvitationSend('inv-3')).toBeUndefined();
});
