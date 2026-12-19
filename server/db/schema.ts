import { randomUUID } from 'node:crypto';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const note = sqliteTable(
  'note',
  {
    content: text().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    id: text()
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    updatedAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index('note_updated_at_idx').on(table.updatedAt)],
);

const schema = { note };

export default schema;

export type NoteRow = typeof note.$inferSelect;
