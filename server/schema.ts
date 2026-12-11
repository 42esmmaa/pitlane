import { index, integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core'
import type { Ticket } from '../src/model'

export const tickets = pgTable('tickets', {
  id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1001 }),
  owner: text().notNull(),
  version: integer().notNull().default(1),
  ticket: jsonb().$type<Omit<Ticket, 'id'>>().notNull(),
}, table => [index('tickets_owner_idx').on(table.owner)])
