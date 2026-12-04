import { redactValue } from '@/libs/logger-redaction';

interface SentryEventLike {
  message?: string;
  transaction?: string;
  logentry?: { message?: string; params?: unknown[] };
  request?: {
    cookies?: unknown;
    env?: unknown;
    headers?: Record<string, string>;
    url?: string;
    query_string?: unknown;
    data?: unknown;
  };
  user?: { id?: string | number; email?: string; ip_address?: string | null; username?: string };
  tags?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  exception?: { values?: { value?: string }[] };
  breadcrumbs?: { message?: string; data?: Record<string, unknown> }[];
}

const SECRET_PARAM =
  /(?:[?&]|\b)(?:access[_-]?token|refresh[_-]?token|token|code|secret|client[_-]?secret|otp|api[-_]?key|private[-_]?key|key|password|session|auth|authorization|credential|signature|jwt|e-?mail|email|user(?:name|[_-]?id)?|ip(?:[_-]?address)?)[a-z0-9_.-]*=[^&#\s"'`,;)]*/giu;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu;
const IPV4 =
  /\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\b/gu;
const IPV6_CANDIDATE = /(?<![0-9a-f])(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}(?![0-9a-f])/giu;
const SENSITIVE_HEADER =
  /^(?:authorization|proxy-authorization|cookie|set-cookie|.*(?:api[-_]?key|access[-_]?token|auth(?:orization)?|client[-_]?secret|password|session|token|secret|client[-_]?ip|forwarded[-_]?for|real[-_]?ip|connecting[-_]?ip|e-?mail|email).*)$/iu;

function isIPv6Address(value: string): boolean {
  const compressed = value.includes('::');
  if (compressed && value.indexOf('::') !== value.lastIndexOf('::')) {
    return false;
  }
  const groups = value.split(':').filter(Boolean);
  if (groups.some((group) => group.length > 4 || !/^[0-9a-f]+$/iu.test(group))) {
    return false;
  }
  return compressed ? groups.length < 8 : groups.length === 8;
}

export function scrubString(value: string): string {
  return value
    .replaceAll(SECRET_PARAM, (match) => `${match.slice(0, match.indexOf('=') + 1)}[REDACTED]`)
    .replaceAll(EMAIL, '[REDACTED]')
    .replaceAll(IPV4, '[REDACTED]')
    .replaceAll(IPV6_CANDIDATE, (candidate) =>
      isIPv6Address(candidate) ? '[REDACTED]' : candidate,
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function scrubStrings(value: unknown): unknown {
  if (typeof value === 'string') {
    return scrubString(value);
  }
  if (Array.isArray(value)) {
    return value.map(scrubStrings);
  }
  if (value instanceof Error) {
    return { name: scrubString(value.name), message: scrubString(value.message) };
  }
  if (isRecord(value) && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, scrubStrings(child)]),
    );
  }
  return value;
}

function scrubData(value: Record<string, unknown>): Record<string, unknown> {
  const scrubbed = scrubStrings(redactValue(value));
  return isRecord(scrubbed) ? scrubbed : {};
}

function scrubRequest(request: NonNullable<SentryEventLike['request']>): void {
  delete request.cookies;
  delete request.data;
  delete request.env;
  delete request.query_string;
  if (request.url) {
    request.url = scrubString(request.url);
  }
  if (request.headers) {
    request.headers = Object.fromEntries(
      Object.entries(request.headers)
        .filter(([name]) => !SENSITIVE_HEADER.test(name))
        .map(([name, value]) => [name, scrubString(value)]),
    );
  }
}

function scrubLogentry(logentry: NonNullable<SentryEventLike['logentry']>): void {
  if (logentry.message) {
    logentry.message = scrubString(logentry.message);
  }
  if (logentry.params) {
    logentry.params = logentry.params.map((param) => scrubStrings(redactValue(param)));
  }
}

/** Removes secrets and personal data before Sentry sends an event. */
export function scrubEvent<T extends SentryEventLike>(event: T): T {
  if (event.request) {
    scrubRequest(event.request);
  }

  if (event.user) {
    event.user = event.user.id === undefined ? {} : { id: event.user.id };
  }

  if (event.message) {
    event.message = scrubString(event.message);
  }
  if (event.transaction) {
    event.transaction = scrubString(event.transaction);
  }
  if (event.logentry) {
    scrubLogentry(event.logentry);
  }
  if (event.tags) {
    event.tags = scrubData(event.tags);
  }
  for (const entry of event.exception?.values ?? []) {
    if (entry.value) {
      entry.value = scrubString(entry.value);
    }
  }
  if (event.extra) {
    event.extra = scrubData(event.extra);
  }
  for (const crumb of event.breadcrumbs ?? []) {
    if (crumb.message) {
      crumb.message = scrubString(crumb.message);
    }
    if (crumb.data) {
      crumb.data = scrubData(crumb.data);
    }
  }
  return event;
}
