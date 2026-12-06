import { getLogger } from '@/libs/logger';

const MAX_BYTES = 10_000;
const clip = (value: unknown) => (typeof value === 'string' ? value.slice(0, 200) : undefined);

export async function POST(request: Request): Promise<Response> {
  const declared = Number(request.headers.get('content-length'));
  if (!Number.isFinite(declared) || declared > MAX_BYTES) {
    return new Response(null, { status: 413 });
  }
  const body = await request.text();
  if (body.length > MAX_BYTES) {
    return new Response(null, { status: 413 });
  }

  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    const report = (parsed['csp-report'] ?? parsed) as Record<string, unknown>;
    getLogger('security').warning('CSP violation: {directive} blocked {blocked} on {document}', {
      directive: clip(report['violated-directive']),
      blocked: clip(report['blocked-uri']),
      document: clip(report['document-uri']),
    });
  } catch {
    // Malformed reports are ignored.
  }

  return new Response(null, { status: 204 });
}
