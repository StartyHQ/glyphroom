// The app's tables, as Drizzle definitions: see "Database" in AGENTS.md.
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from '@/db/auth-users';

export const icons = pgTable(
  'icons',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    prompt: text().notNull(),
    style: text().notNull(),
    palette: text().notNull(),
    parentId: integer(),
    jobId: text().notNull().unique(),
    status: text({ enum: ['pending', 'done', 'failed'] })
      .notNull()
      .default('pending'),
    imageUrl: text(),
    archivedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('icons_user_created_idx').on(table.userId, table.createdAt)]
);
