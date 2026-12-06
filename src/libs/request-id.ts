export const REQUEST_ID_HEADER = 'x-request-id';

const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/u;

export function resolveRequestId(
  incoming: string | null | undefined,
  generate: () => string = () => crypto.randomUUID(),
): string {
  return incoming && SAFE_ID.test(incoming) ? incoming : generate();
}

export function withRequestIdHeader(headers: Headers, requestId: string): Headers {
  const updatedHeaders = new Headers(headers);
  updatedHeaders.set(REQUEST_ID_HEADER, requestId);
  return updatedHeaders;
}
