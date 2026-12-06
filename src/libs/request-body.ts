import { getLogger } from '@/libs/logger';

const MAX_BODY_BYTES = 10_000;
const logger = getLogger('security');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface CollectedBody {
  chunks: Uint8Array[];
  byteLength: number;
}

async function cancelOversizedBody(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<void> {
  try {
    await reader.cancel();
  } catch (error) {
    if (error instanceof Error) {
      logger.error(error, { operation: 'cancel-oversized-request-body' });
    } else {
      logger.error('Request body clone cancellation failed', { error });
    }
  }
}

async function collectBody(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  chunks: Uint8Array[],
  byteLength: number,
): Promise<CollectedBody | undefined> {
  const { done, value } = await reader.read();
  if (done) {
    return { chunks, byteLength };
  }

  const nextByteLength = byteLength + value.byteLength;
  if (nextByteLength > MAX_BODY_BYTES) {
    void cancelOversizedBody(reader);
    return undefined;
  }

  chunks.push(value);
  return collectBody(reader, chunks, nextByteLength);
}

async function readJsonBody(request: Request): Promise<unknown | undefined> {
  const { body } = request.clone();
  if (!body) {
    return undefined;
  }

  const reader = body.getReader();
  let collected: CollectedBody | undefined;
  try {
    collected = await collectBody(reader, [], 0);
  } finally {
    reader.releaseLock();
  }
  if (!collected) {
    return undefined;
  }

  const bytes = new Uint8Array(collected.byteLength);
  let offset = 0;
  for (const chunk of collected.chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return undefined;
    }
    throw error;
  }
}

export async function readEmail(request: Request): Promise<string | undefined> {
  if (request.method !== 'POST') {
    return undefined;
  }

  const mediaType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return undefined;
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength !== null && Number(contentLength) > MAX_BODY_BYTES) {
    return undefined;
  }

  const body = await readJsonBody(request);
  if (!isRecord(body) || typeof body.email !== 'string') {
    return undefined;
  }

  const email = body.email.trim().toLowerCase();
  return email.length > 0 && email.length <= 254 ? email : undefined;
}
