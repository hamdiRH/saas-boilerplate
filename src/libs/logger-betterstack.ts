import { setTimeout as delay } from 'node:timers/promises';

import { getLogger } from '@logtape/logtape';
import type { LogRecord, Sink } from '@logtape/logtape';

import { redactValue } from '@/libs/logger-redaction';

interface Options {
  endpoint: string;
  token: string;
  fetchImpl?: typeof fetch;
  maxBatch?: number;
  maxQueue?: number;
  flushIntervalMs?: number;
  retries?: number;
}

export type FlushableSink = Sink & { flush: () => Promise<void> };

const SEND_TIMEOUT_MS = 5000;
const MAX_RETRIES = 5;
const metaLogger = getLogger(['logtape', 'meta']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toPayload(record: LogRecord): Record<string, unknown> {
  const properties = redactValue(record.properties);
  const safeProperties = isRecord(properties) ? properties : {};

  return {
    ...safeProperties,
    dt: new Date(record.timestamp).toISOString(),
    level: record.level,
    category: record.category.join('.'),
    message: record.message
      .map((part) => {
        const redacted = redactValue(part);
        return typeof redacted === 'string' ? redacted : JSON.stringify(redacted);
      })
      .join(''),
  };
}

function reportFailure(attempts: number, status?: number): void {
  metaLogger.error('Better Stack log batch delivery failed', {
    attempts,
    ...(status === undefined ? {} : { status }),
  });
}

export function createBetterStackSink({
  endpoint,
  token,
  fetchImpl = fetch,
  maxBatch = 50,
  maxQueue = 1000,
  flushIntervalMs = 2000,
  retries = 2,
}: Options): FlushableSink {
  const url = new URL(endpoint);
  if (url.protocol !== 'https:') {
    throw new TypeError('Better Stack endpoint must use HTTPS.');
  }
  if (!token.trim()) {
    throw new TypeError('Better Stack source token must not be empty.');
  }
  if (!Number.isSafeInteger(maxBatch) || maxBatch < 1) {
    throw new RangeError('maxBatch must be a positive integer.');
  }
  if (!Number.isSafeInteger(maxQueue) || maxQueue < 1) {
    throw new RangeError('maxQueue must be a positive integer.');
  }
  if (!Number.isSafeInteger(flushIntervalMs) || flushIntervalMs < 0) {
    throw new RangeError('flushIntervalMs must be a non-negative integer.');
  }
  if (!Number.isSafeInteger(retries) || retries < 0 || retries > MAX_RETRIES) {
    throw new RangeError(`retries must be an integer between 0 and ${MAX_RETRIES}.`);
  }

  const queue: Record<string, unknown>[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flushPromise: Promise<void> | undefined;
  let droppedCount = 0;

  async function send(batch: Record<string, unknown>[]): Promise<void> {
    async function sendAttempt(attempt: number): Promise<void> {
      let response: Response;
      try {
        response = await fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(batch),
          signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        });
      } catch {
        if (attempt < retries) {
          await delay(100 * 2 ** attempt);
          return sendAttempt(attempt + 1);
        }
        reportFailure(attempt + 1);
        return;
      }

      if (response.ok) {
        return;
      }

      const { status } = response;
      const retryable = status === 408 || status === 429 || status >= 500;
      if (!retryable || attempt >= retries) {
        reportFailure(attempt + 1, status);
        return;
      }

      await delay(100 * 2 ** attempt);
      return sendAttempt(attempt + 1);
    }

    await sendAttempt(0);
  }

  async function drain(): Promise<void> {
    if (queue.length === 0) {
      return;
    }
    if (droppedCount > 0) {
      metaLogger.warning('Better Stack log queue overflow; oldest records were dropped', {
        count: droppedCount,
      });
      droppedCount = 0;
    }
    const batch = queue.splice(0, maxBatch);
    await send(batch);
    return drain();
  }

  function flush(): Promise<void> {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (flushPromise) {
      return flushPromise;
    }
    if (queue.length === 0) {
      return Promise.resolve();
    }

    const currentFlush = drain().finally(() => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      if (flushPromise === currentFlush) {
        flushPromise = undefined;
      }
      if (queue.length > 0) {
        return flush();
      }
    });
    flushPromise = currentFlush;
    return currentFlush;
  }

  const sink = (record: LogRecord): void => {
    queue.push(toPayload(record));
    const overflow = queue.length - maxQueue;
    if (overflow > 0) {
      queue.splice(0, overflow);
      droppedCount += overflow;
    }

    if (queue.length >= maxBatch || flushPromise) {
      void flush();
    } else if (timer === undefined) {
      timer = setTimeout(() => {
        timer = undefined;
        void flush();
      }, flushIntervalMs);
      timer.unref?.();
    }
  };

  return Object.assign(sink, { flush });
}
