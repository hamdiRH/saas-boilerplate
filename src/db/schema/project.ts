import { index, pgEnum, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

import { user } from './auth';
import { organization } from './org';

export const projectStatus = pgEnum('project_status', ['active', 'archived']);

export const project = pgTable(
  'project',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    status: projectStatus('status').notNull().default('active'),
    createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('project_org_created_idx').on(table.organizationId, table.createdAt)],
);
