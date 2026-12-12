import type { TicketEvent } from '../model'
import type { Messages } from './en'

/**
 * Ticket events, activity entries and asset history are stored with canonical English text, locally and in
 * PostgreSQL. These helpers translate the known system phrases when they are displayed. Free text such as
 * work notes, ticket titles and names is shown as recorded.
 */
export const recordLabels = [
  'Ticket created', 'Device linked', 'Assignee set', 'Assignee changed', 'Linked device changed', 'Ticket details updated',
  'Public reply', 'Work note added', 'First response recorded', 'Resolution recorded', 'Imported work notes',
  'Public reply posted', 'Ticket updated', 'Asset added', 'Asset assigned', 'Asset updated',
  'Compliance control reopened', 'Compliance control confirmed', 'Onboarding task completed', 'Onboarding task reopened',
  'User account created', 'Laptop returned to stock',
] as const
export type RecordLabel = typeof recordLabels[number]

const isRecordLabel = (value: string): value is RecordLabel => recordLabels.includes(value as RecordLabel)

function lookup<T extends string>(table: Record<T, string>, value: string) {
  return Object.hasOwn(table, value) ? table[value as T] : undefined
}

/** Translates a single stored term such as a status, a checklist task or a placeholder. */
export function recordTerm(value: string, t: Messages): string {
  return lookup(t.status, value) ?? lookup(t.priority, value) ?? lookup(t.assetStatus, value) ?? lookup(t.task, value)
    ?? lookup(t.control, value) ?? lookup(t.deviceType, value) ?? lookup(t.category, value) ?? lookup(t.records.terms, value) ?? value
}

export function recordLabel(label: string, t: Messages): string {
  if (isRecordLabel(label)) return t.records.labels[label]
  const patterns: [RegExp, (term: string) => string][] = [
    [/^Status changed to (.+)$/, t.records.statusChanged],
    [/^Priority changed to (.+)$/, t.records.priorityChanged],
    [/^Ticket created as (.+)$/, t.records.createdAs],
    [/^Ticket moved to (.+)$/, t.records.movedTo],
  ]
  for (const [pattern, format] of patterns) {
    const match = pattern.exec(label)
    if (match) return format(recordTerm(match[1], t))
  }
  return label
}

/** System details join terms with " · " and transitions with " → ". */
export function recordDetail(detail: string, t: Messages): string {
  return detail.split(' → ').map(side => side.split(' · ').map(segment => {
    const from = /^From (.+)$/.exec(segment)
    if (from) return t.records.from(recordTerm(from[1], t))
    const laptop = /^(.+): laptop requirement (blocked|satisfied)$/.exec(segment)
    if (laptop) return t.records.laptopRequirement(laptop[1], laptop[2] === 'blocked')
    return recordTerm(segment, t)
  }).join(' · ')).join(' → ')
}

/** Notes and public replies are free text. Only system change details are translated. */
export function eventDetail(event: Pick<TicketEvent, 'kind' | 'detail'>, t: Messages) {
  if (!event.detail) return undefined
  return event.kind === 'change' || event.kind === 'resolution' ? recordDetail(event.detail, t) : event.detail
}
