import { isActive, type Ticket, type TicketEvent } from './model'

export function ticketHistory(ticket: Ticket): TicketEvent[] {
  if (ticket.history) return ticket.history
  const entries: TicketEvent[] = [{
    id: 'legacy-created', at: ticket.createdAt, kind: 'change', label: 'Ticket created', detail: ticket.requester,
  }]
  if (ticket.resolvedAt) {
    entries.push({ id: 'legacy-resolved', at: ticket.resolvedAt, kind: 'resolution', label: 'Resolution recorded' })
  }
  if (ticket.notes?.trim()) {
    entries.push({
      id: 'legacy-note', at: ticket.resolvedAt || ticket.createdAt, kind: 'note', label: 'Imported work notes', detail: ticket.notes,
    })
  }
  return entries
}

export function recordTicketUpdate(ticket: Ticket, previous: Ticket | undefined, at: string, note: string): Ticket {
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
        ticket.requester !== previous.requester || ticket.category !== previous.category) {
      add('change', 'Ticket details updated')
    }
  }
  if (note.trim()) add('note', 'Work note added', note.trim())
  return { ...ticket, notes: '', history }
}
