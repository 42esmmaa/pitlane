import { isActive, type Ticket } from './model'

const hour = 3_600_000
export const slaPolicy = {
  Critical: { response: 0.5, resolution: 4 },
  High: { response: 2, resolution: 8 },
  Medium: { response: 8, resolution: 24 },
  Low: { response: 24, resolution: 72 },
} as const

export type SlaState = 'On Track' | 'At Risk' | 'Breached' | 'SLA Met'

export function ticketSla(ticket: Ticket, now: number) {
  const started = Date.parse(ticket.createdAt)
  const policy = slaPolicy[ticket.priority]
  function target(hours: number, doneAt?: string, closed = false) {
    const duration = hours * hour
    const deadline = started + duration
    const remaining = deadline - (doneAt ? Date.parse(doneAt) : now)
    const state: SlaState = doneAt ? remaining >= 0 ? 'SLA Met' : 'Breached'
      : closed || remaining < 0 ? 'Breached' : remaining <= duration / 4 ? 'At Risk' : 'On Track'
    return { deadline, remaining, state, doneAt }
  }
  const closed = !isActive(ticket)
  const response = target(policy.response, ticket.firstResponseAt, closed)
  const resolution = target(policy.resolution, closed ? ticket.resolvedAt : undefined, closed)
  const states = [response.state, resolution.state]
  const state: SlaState = states.includes('Breached') ? 'Breached' : states.includes('At Risk') ? 'At Risk'
    : states.every(value => value === 'SLA Met') ? 'SLA Met' : 'On Track'
  return { response, resolution, state }
}

export function slaCompliance(tickets: Ticket[], now: number) {
  const closed = tickets.filter(ticket => !isActive(ticket))
  const met = closed.filter(ticket => ticketSla(ticket, now).state === 'SLA Met').length
  return { met, total: closed.length, rate: closed.length ? Math.round(met * 100 / closed.length) : null }
}

/** Active tickets whose response or resolution deadline has passed. Matches the Service Desk filter status=active&sla=Breached. */
export function activeSlaBreaches(tickets: Ticket[], now: number) {
  return tickets.filter(ticket => isActive(ticket) && ticketSla(ticket, now).state === 'Breached')
}
