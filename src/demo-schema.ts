import { z } from 'zod'
import { assetStatuses, categories, priorities, statuses, taskNames, ticketTypes } from './model'
import { assetChangeError } from './business-rules'

const date = z.iso.datetime()
const ticket = z.object({
  id: z.string().regex(/^IT-\d+$/), title: z.string(), description: z.string(),
  requester: z.string(), assignee: z.string(), category: z.enum(categories),
  status: z.enum(statuses), priority: z.enum(priorities), type: z.enum(ticketTypes).optional(),
  createdAt: date, resolvedAt: date.optional(), firstResponseAt: date.optional(),
  notes: z.string(), assetId: z.string().optional(), history: z.array(z.object({
    id: z.string(), at: date, label: z.string(), detail: z.string().optional(),
    kind: z.enum(['change', 'note', 'reply', 'resolution']),
  })).optional(),
}).refine(ticket => {
  const started = Date.parse(ticket.createdAt)
  const closed = ticket.status === 'Resolved' || ticket.status === 'Closed'
  return (!ticket.firstResponseAt || Date.parse(ticket.firstResponseAt) >= started)
    && (closed ? Boolean(ticket.resolvedAt && Date.parse(ticket.resolvedAt) >= started) : !ticket.resolvedAt)
})

const asset = z.object({
  id: z.string().regex(/^AST-\d+$/), name: z.string(), type: z.string(), employee: z.string(),
  status: z.enum(assetStatuses), location: z.string(), serial: z.string().optional(),
  history: z.array(z.object({ at: date, from: z.string(), to: z.string() })).optional(),
}).refine(value => !assetChangeError(value))

export const demoSchema = z.object({
  tickets: z.array(ticket),
  assets: z.array(asset),
  onboardings: z.array(z.object({
    id: z.string(), employee: z.string(), role: z.string(), team: z.string(), startDate: date,
    tasks: z.array(z.boolean()).length(taskNames.length), requiresLaptop: z.boolean().optional(),
    controls: z.record(z.string(), z.object({ by: z.string(), at: date })).optional(),
  })),
  activity: z.array(z.object({
    id: z.string(), label: z.string(), detail: z.string(), at: date, kind: z.enum(['ticket', 'asset', 'onboarding']),
  })),
}).refine(data => [data.tickets, data.assets, data.onboardings].every(records => (
  new Set(records.map(record => record.id)).size === records.length
)))
