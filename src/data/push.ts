import 'server-only';
import { db } from '@/db/client';
import type { PushPayload } from '@/libs/pwa/push-payload';
import {
  assertTestPushAllowed,
  removeSubscription,
  saveSubscription,
  sendToUser,
} from '@/services/push';
import type { PushSubscriptionInput, PushTransport } from '@/services/push';

export function savePushSubscriptionForUser(userId: string, input: PushSubscriptionInput) {
  return saveSubscription(db, userId, input);
}

export function removePushSubscriptionForUser(userId: string, endpoint: string) {
  return removeSubscription(db, userId, endpoint);
}

export function assertTestPushAllowedForUser(userId: string) {
  return assertTestPushAllowed(db, userId);
}

export function sendPushToUser(transport: PushTransport, userId: string, payload: PushPayload) {
  return sendToUser(db, transport, userId, payload);
}
