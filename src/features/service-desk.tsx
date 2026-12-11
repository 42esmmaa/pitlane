import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Plus, Search } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { categories, dateLabel, employees, isActive, priorities, statuses, technicians, type Asset, type Ticket } from '../model'

import { ticketHref } from '../routes'

export function ServiceDesk({ route, tickets, newTicket, query, setQuery }: {
  route: string; tickets: Ticket[]; newTicket: () => void; query: string; setQuery: (query: string) => void
}) {
  const filters = new URLSearchParams(route.split('?')[1])
  const status = filters.get('status') ?? ''
  const priority = filters.get('priority') ?? ''

  function filter(key: string, value: string) {
    if (value) filters.set(key, value)
    else filters.delete(key)
    location.hash = 'service-desk' + (filters.size ? '?' + filters.toString() : '')
  }

  const visible = tickets.filter(ticket => {
    const matchesQuery = [ticket.id, ticket.title, ticket.description, ticket.requester, ticket.assignee, ticket.category].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
    return matchesQuery && (!status || (status === 'active' ? isActive(ticket) : ticket.status === status)) && (!priority || ticket.priority === priority)
  })
  return <>
    <PageHeading title="Service Desk" description="Track requests and incidents from intake through resolution.">
      <button className="button primary" onClick={newTicket}><Plus size={18} /> New ticket</button>
    </PageHeading>
    <section className="panel" aria-label="Tickets">
      <div className="toolbar">
        <label className="search"><Search size={17} /><input type="search" placeholder="Search tickets…" aria-label="Search tickets" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters">
          <select aria-label="Filter by status" value={status} onChange={event => filter('status', event.target.value)}>
            <option value="">All statuses</option><option value="active">Active tickets</option>{statuses.map(item => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Filter by priority" value={priority} onChange={event => filter('priority', event.target.value)}>
            <option value="">All priorities</option>{priorities.map(item => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {visible.length ? <div className="table-scroll"><table>
        <thead><tr><th>Ticket</th><th>Status</th><th>Priority</th><th>Requester</th><th>Assignee</th><th>Created</th></tr></thead>
        <tbody>{visible.map(ticket => <tr key={ticket.id}>
          <td><a className="table-link" href={ticketHref(ticket.id, route)}><span className="mono">{ticket.id}</span>{ticket.title}<ArrowUpRight size={14} /></a><small className="cell-caption">{ticket.category}</small></td>
          <td><Badge>{ticket.status}</Badge></td><td><Badge>{ticket.priority}</Badge></td>
          <td>{ticket.requester}</td><td>{ticket.assignee ? <span className="person"><Avatar name={ticket.assignee} />{ticket.assignee}</span> : <span className="muted">Unassigned</span>}</td>
          <td>{dateLabel(ticket.createdAt)}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="No matching tickets">Try a different search or change the filters.</Empty>}
      <div className="table-footer" role="status">{visible.length} of {tickets.length} tickets</div>
    </section>
  </>
}

export function TicketEditor({ ticket, tickets, assets, close, save }: {
  ticket?: Ticket; tickets: Ticket[]; assets: Asset[]; close: () => void; save: (ticket: Ticket, note: string, at: string) => void
}) {
  const [validation, setValidation] = useState('')
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState<Ticket>(() => ticket ?? {
    id: '', title: '', description: '', requester: '', assignee: '', status: 'Open', priority: 'Medium', category: 'General Support', createdAt: '', notes: '',
  })
  const field = <K extends keyof Ticket>(key: K, value: Ticket[K]) => setDraft(previous => ({ ...previous, [key]: value }))

  const needsResolutionNote = (!ticket || isActive(ticket)) && !isActive(draft)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { title, description, requester } = draft
    if (![title, description, requester].every(value => value.trim())) {
      setValidation('Enter a subject, description, and requester.')
      return
    }
    if (needsResolutionNote && !note.trim()) {
      setValidation('Describe how the ticket was resolved.')
      return
    }
    const now = new Date().toISOString()
    const nextId = Math.max(1000, ...tickets.map(item => Number(item.id.slice(3)))) + 1
    save({
      ...draft, title: title.trim(), description: description.trim(), requester: requester.trim(),
      id: draft.id || `IT-${nextId}`, createdAt: draft.createdAt || now,
      resolvedAt: isActive(draft) ? undefined : draft.resolvedAt || now,
    }, note, now)
  }

  return <Modal title={ticket ? 'Edit ticket' : 'New ticket'} subtitle={ticket ? `${ticket.id} · Created ${dateLabel(ticket.createdAt)}` : 'Service Desk'} close={close}>
    <form className="editor" onSubmit={submit}>
      <label>Subject<input value={draft.title} required maxLength={120} onChange={event => field('title', event.target.value)} /></label>
      <label>Description<textarea value={draft.description} required maxLength={4000} rows={3} onChange={event => field('description', event.target.value)} /></label>
      <div className="form-grid">
        <label>Requester<input list="employees" value={draft.requester} required maxLength={80} onChange={event => field('requester', event.target.value)} /><datalist id="employees">{employees.map(employee => <option key={employee} value={employee} />)}</datalist></label>
        <label>Assignee<select value={draft.assignee} onChange={event => field('assignee', event.target.value)}><option value="">Unassigned</option>{technicians.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Category<select value={draft.category} onChange={event => field('category', event.target.value as Ticket['category'])}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Priority<select value={draft.priority} onChange={event => field('priority', event.target.value as Ticket['priority'])}>{priorities.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Status<select value={draft.status} onChange={event => field('status', event.target.value as Ticket['status'])}>{statuses.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Linked device<select value={draft.assetId ?? ''} onChange={event => field('assetId', event.target.value || undefined)}>
          <option value="">No device</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.id} · {asset.name}{asset.employee ? ` · ${asset.employee}` : ''}</option>)}
        </select></label>
      </div>
      <label>{needsResolutionNote ? 'Resolution note' : 'New work note'}<textarea value={note} rows={2} maxLength={4000} required={needsResolutionNote} onChange={event => setNote(event.target.value)} /></label>
      {validation && <p role="alert" className="storage-error">{validation}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" type="submit">{ticket ? 'Save changes' : 'Create ticket'}</button></div>
    </form>
  </Modal>
}
