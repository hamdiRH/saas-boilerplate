const TRACK_MS = 30_000;

const sends = new Map<string, Promise<void>>();

export function trackInvitationSend(invitationId: string, send: Promise<void>): Promise<void> {
  sends.set(invitationId, send);
  const timer = setTimeout(() => sends.delete(invitationId), TRACK_MS);
  timer.unref();
  return send;
}

export function takeInvitationSend(invitationId: string): Promise<void> | undefined {
  const send = sends.get(invitationId);
  sends.delete(invitationId);
  return send;
}
