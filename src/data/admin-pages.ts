import 'server-only';
import { db } from '@/db/client';

import { findUserById, listSessionsForUser, searchUsers } from './admin-queries';

export const adminSearchUsers = (options?: Parameters<typeof searchUsers>[1]) =>
  searchUsers(db, options);
export const adminFindUser = (id: string) => findUserById(db, id);
export const adminListSessions = (userId: string) => listSessionsForUser(db, userId);
