import { and, desc, eq, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { categories, isActive, priorities, statuses, ticketTypes, type Ticket } from '../src/model'
import type { SharedTicket } from '../src/shared-contract'
import { employeeTicket, recordTicketUpdate } from '../src/ticket-history'
import type { Principal, VerifyToken } from './auth'
import { tickets } from './schema'

type Database = Pick<PgDatabase<PgQueryResultHKT>, 'select' | 'insert' | 'update' | 'execute'>
const fields = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(4000),
  category: z.enum(categories),
  type: z.enum(ticketTypes).optional(),
})
const edit = z.strictObject({
  ...fields.shape,
  assignee: z.string().trim().max(80),
  status: z.enum(statuses),
  priority: z.enum(priorities),
  note: z.string().trim().max(4000),
  visibility: z.enum(['internal', 'public']).default('internal'),
})

function problem(c: Context, status: 400 | 401 | 403 | 404 | 412 | 428 | 500 | 503, title: string) {
  return c.json({ type: 'about:blank', title, status }, status, { 'Content-Type': 'application/problem+json' })
}

function serialize(row: typeof tickets.$inferSelect, principal: Principal): SharedTicket {
  const ticket = { ...row.ticket, id: `IT-${row.id}`, version: row.version }
  return principal.role === 'employee'
    ? employeeTicket(ticket)
    : ticket
}

function ticketNumber(value: string) {
  const match = /^IT-([1-9]\d{0,9})$/.exec(value)
  const id = Number(match?.[1])
  return Number.isInteger(id) && id <= 2_147_483_647 ? id : undefined
}

export function createApi(db: Database, verify: VerifyToken) {
  const app = new Hono<{ Variables: { principal: Principal } }>()
  app.get('/health', c => c.json({ status: 'ok' }))
  app.get('/health/readiness', async c => {
    try {
      await db.execute(sql`select 1`)
      return c.json({ status: 'up' })
    } catch {
      return problem(c, 503, 'Database is unavailable.')
    }
  })

  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    const authorization = c.req.header('Authorization')
    const principal = authorization?.startsWith('Bearer ') ? await verify(authorization.slice(7)) : null
    if (!principal) {
      c.header('WWW-Authenticate', 'Bearer')
      return problem(c, 401, 'A valid workspace access token is required.')
    }
    c.set('principal', principal)
    await next()
  })

  app.get('/api/me', c => {
    const { name, username, role } = c.get('principal')
    return c.json({ name, username, role })
  })

  app.get('/api/tickets', async c => {
    const principal = c.get('principal')
    const scope = principal.role === 'employee' ? eq(tickets.owner, principal.subject) : undefined
    const rows = await db.select().from(tickets).where(scope).orderBy(desc(tickets.id))
    return c.json(rows.map(row => serialize(row, principal)))
  })

  app.post('/api/tickets', async c => {
    const input = fields.strict().safeParse(await c.req.json().catch(() => undefined))
    if (!input.success) return problem(c, 400, 'Enter a valid subject, description, and category.')
    const principal = c.get('principal')
    const now = new Date().toISOString()
    const ticket = recordTicketUpdate({
      ...input.data, id: '', requester: principal.name, assignee: '', status: 'Open',
      priority: 'Medium', createdAt: now, notes: '',
    }, undefined, now, '')
    const { id: _id, ...payload } = ticket
    const [row] = await db.insert(tickets).values({ owner: principal.subject, ticket: payload }).returning()
    return c.json(serialize(row, principal), 201, { Location: `/api/tickets/IT-${row.id}`, ETag: `"${row.version}"` })
  })

  app.get('/api/tickets/:id', async c => {
    const principal = c.get('principal')
    const id = ticketNumber(c.req.param('id'))
    if (!id) return problem(c, 404, 'Ticket not found.')
    const [row] = await db.select().from(tickets).where(and(
      eq(tickets.id, id),
      principal.role === 'employee' ? eq(tickets.owner, principal.subject) : undefined,
    ))
    if (!row) return problem(c, 404, 'Ticket not found.')
    return c.json(serialize(row, principal), 200, { ETag: `"${row.version}"` })
  })

  app.patch('/api/tickets/:id', async c => {
    const principal = c.get('principal')
    if (principal.role === 'employee') return problem(c, 403, 'Only service desk operators can edit tickets.')
    const id = ticketNumber(c.req.param('id'))
    if (!id) return problem(c, 404, 'Ticket not found.')
    const expected = /^"(\d+)"$/.exec(c.req.header('If-Match') ?? '')?.[1]
    if (!expected) return problem(c, 428, 'A ticket version is required in If-Match.')
    const input = edit.safeParse(await c.req.json().catch(() => undefined))
    if (!input.success) return problem(c, 400, 'The ticket update contains invalid fields.')
    const [current] = await db.select().from(tickets).where(eq(tickets.id, id))
    if (!current) return problem(c, 404, 'Ticket not found.')
    if (current.version !== Number(expected)) return problem(c, 412, 'The ticket changed. Refresh it before saving again.')
    const previous: Ticket = { ...current.ticket, id: `IT-${id}` }
    const { note, visibility, ...changes } = input.data
    const next = { ...previous, ...changes }
    const now = new Date().toISOString()
    if (isActive(previous) && !isActive(next) && !note) return problem(c, 400, 'A resolution note is required.')
    const { id: _id, ...ticket } = recordTicketUpdate(next, previous, now, note, visibility)
    const [updated] = await db.update(tickets).set({ ticket, version: current.version + 1 })
      .where(and(eq(tickets.id, current.id), eq(tickets.version, current.version))).returning()
    if (!updated) return problem(c, 412, 'The ticket changed. Refresh it before saving again.')
    return c.json(serialize(updated, principal), 200, { ETag: `"${updated.version}"` })
  })

  app.onError((error, c) => {
    console.error('PITLANE API request failed:', error.message)
    return problem(c, 500, 'The request could not be completed.')
  })
  return app
}
