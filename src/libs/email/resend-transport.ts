import { setTimeout as delay } from 'node:timers/promises';

import { ExternalServiceError } from '@/libs/errors';

import type { EmailMessage, EmailTransport } from './types';

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 400;
const MAX_DELAY_MS = 3000;
const MAX_DETAIL_LENGTH = 200;

type Sleep = (ms: number) => Promise<void>;

const defaultSleep: Sleep = (ms) => delay(ms);

function retryDelay(response: Response, attempt: number): number {
  const seconds = Number(response.headers.get('retry-after'));
  const requested = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  return Math.min(Math.max(requested, BASE_DELAY_MS * 2 ** (attempt - 1)), MAX_DELAY_MS);
}

async function providerDetail(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const { message } = body;
      if (typeof message === 'string' && message.length > 0) {
        return message.slice(0, MAX_DETAIL_LENGTH);
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/** Minimal Resend client over fetch — no SDK dependency. */
export class ResendTransport implements EmailTransport {
  private readonly apiKey: string;
  private readonly from: string;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: Sleep;

  constructor(
    apiKey: string,
    from: string,
    fetchImpl: typeof fetch = fetch,
    sleep: Sleep = defaultSleep,
  ) {
    this.apiKey = apiKey;
    this.from = from;
    this.fetchImpl = fetchImpl;
    this.sleep = sleep;
  }

  private async post(body: string, attempt: number): Promise<Response> {
    const response = await this.fetchImpl('https://api.resend.com/emails', {
      body,
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      method: 'POST',
    });
    if (RETRYABLE_STATUSES.has(response.status) && attempt < MAX_ATTEMPTS) {
      await this.sleep(retryDelay(response, attempt));
      return this.post(body, attempt + 1);
    }
    return response;
  }

  async send(message: EmailMessage): Promise<void> {
    const response = await this.post(
      JSON.stringify({
        from: this.from,
        html: message.html,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        subject: message.subject,
        tags: Object.entries(message.tags ?? {}).map(([name, value]) => ({ name, value })),
        text: message.text,
        to: [message.to],
      }),
      1,
    );

    if (!response.ok) {
      let hint: string | undefined;
      if (response.status === 401) {
        hint = 'Check RESEND_API_KEY.';
      } else if (response.status === 403 || response.status === 422) {
        hint = 'Check EMAIL_FROM and verify the sender domain in Resend.';
      } else if (response.status === 429) {
        hint = 'Resend rate limit reached after retries.';
      }
      const detail = await providerDetail(response);

      const errorMessage = [
        `Resend responded with HTTP ${response.status}.`,
        hint,
        detail ? `Resend said: ${detail}` : undefined,
      ]
        .filter(Boolean)
        .join(' ');
      throw new ExternalServiceError({ message: errorMessage });
    }
  }
}
