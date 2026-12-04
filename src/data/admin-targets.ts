import 'server-only';
import { db } from '@/db/client';
import { NotFoundError } from '@/libs/errors';

import { findUserById } from './admin-queries';

export async function findAdminTarget(userId: string) {
  const row = await findUserById(db, userId);
  if (!row) {
    throw new NotFoundError();
  }
  return row;
}
