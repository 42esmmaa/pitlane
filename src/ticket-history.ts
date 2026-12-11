import { isActive, type Ticket, type TicketEvent } from './model'

export function ticketHistory(ticket: Ticket): TicketEvent[] {
  if (ticket.history) return ticket.history
  const entries: TicketEvent[] = [{
    id: 'legacy-created', at: ticket.createdAt, kind: 'change', label: 'Ticket created', detail: ticket.requester,
  }]
  if (ticket.firstResponseAt) {
    entries.push({ id: 'legacy-response', at: ticket.firstResponseAt, kind: 'reply', label: 'First response recorded' })
  }
  if (ticket.resolvedAt) {
    entries.push({ id: 'legacy-resolved', at: ticket.resolvedAt, kind: 'resolution', label: 'Resolution recorded' })
  }
  if (ticket.notes?.trim()) {
    entries.push({
      id: 'legacy-note', at: ticket.resolvedAt || ticket.createdAt, kind: 'note', label: 'Imported work notes', detail: ticket.notes,
    })
  }
  return entries.sort((a, b) => a.at.localeCompare(b.at))
}

export function recordTicketUpdate(ticket: Ticket, previous: Ticket | undefined, at: string, note: string, visibility: 'internal' | 'public' = 'internal'): Ticket {
  const history = previous ? [...ticketHistory(previous)] : []
  const add = (kind: TicketEvent['kind'], label: string, detail?: string) =>
    history.push({ id: crypto.randomUUID(), at, kind, label, detail })

  if (!previous) {
    add('change', 'Ticket created', ticket.requester)
    if (!isActive(ticket)) add('resolution', `Ticket created as ${ticket.status}`)
    if (ticket.assetId) add('change', 'Device linked', ticket.assetId)
    if (ticket.assignee) add('change', 'Assignee set', ticket.assignee)
  } else {
    if (ticket.status !== previous.status) {
      add(isActive(previous) && !isActive(ticket) ? 'resolution' : 'change', `Status changed to ${ticket.status}`, `From ${previous.status}`)
    }
    if (ticket.priority !== previous.priority) {
      add('change', `Priority changed to ${ticket.priority}`, `From ${previous.priority}`)
    }
    if (ticket.assignee !== previous.assignee) {
      add('change', 'Assignee changed', `${previous.assignee || 'Unassigned'} → ${ticket.assignee || 'Unassigned'}`)
    }
    if (ticket.assetId !== previous.assetId) {
      add('change', 'Linked device changed', `${previous.assetId || 'No device'} → ${ticket.assetId || 'No device'}`)
    }
    if (ticket.title !== previous.title || ticket.description !== previous.description ||
        ticket.requester !== previous.requester || ticket.category !== previous.category || ticket.type !== previous.type) {
      add('change', 'Ticket details updated')
    }
  }
  const reply = Boolean(note.trim()) && visibility === 'public'
  if (note.trim()) add(reply ? 'reply' : 'note', reply ? 'Public reply' : 'Work note added', note.trim())
  return {
    ...ticket,
    type: ticket.type ?? 'Incident',
    firstResponseAt: previous?.firstResponseAt ?? (reply && (!previous || isActive(previous)) ? at : undefined),
    resolvedAt: isActive(ticket) ? undefined : (previous && !isActive(previous) ? previous.resolvedAt : undefined) ?? at,
    notes: '',
    history,
  }
}

export function employeeTicket<T extends Ticket>(ticket: T): T {
  return { ...ticket, notes: '', history: ticketHistory(ticket).filter(event => (
    event.kind === 'change' || event.kind === 'reply' || event.kind === 'resolution'
  )) }
}
