import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Plus, Search } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { categories, dateLabel, employees, isActive, priorities, statuses, technicians, ticketTypes, type Asset, type Ticket } from '../model'

import { useSlaClock } from '../components/sla'
import { articleSuggestions } from '../knowledge'
import { ticketSla } from '../sla'
import { ticketHref } from '../routes'

export function ServiceDesk({ route, tickets, newTicket, query, setQuery, operator = 'Alex Morgan', employee = false }: {
  route: string; tickets: Ticket[]; newTicket: () => void; query: string; setQuery: (query: string) => void; operator?: string; employee?: boolean
}) {
  const now = useSlaClock()
  const filters = new URLSearchParams(route.split('?')[1])
  const status = filters.get('status') ?? ''
  const sla = filters.get('sla') ?? ''
  const type = filters.get('type') ?? ''
  const priority = filters.get('priority') ?? ''
  const queue = employee ? '' : filters.get('queue') ?? ''
  const queues = [
    ['', 'All tickets'],
    ['mine', 'My queue'],
    ['unassigned', 'Unassigned'],
    ['waiting', 'Waiting for user'],
  ]

  function filter(key: string, value: string) {
    if (value) filters.set(key, value)
    else filters.delete(key)
    location.hash = 'service-desk' + (filters.size ? '?' + filters.toString() : '')
  }

  function queueHref(value: string) {
    const next = new URLSearchParams(filters)
    next.delete('status')
    next.delete('priority')
    next.delete('sla')
    next.delete('type')
    if (value) next.set('queue', value)
    else next.delete('queue')
    return '#service-desk' + (next.size ? '?' + next.toString() : '')
  }

  const visible = tickets.filter(ticket => {
    const matchesQuery = [ticket.id, ticket.title, ticket.description, ticket.requester, ticket.assignee, ticket.category].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
    const matchesQueue = queue === 'mine' ? isActive(ticket) && ticket.assignee === operator
      : queue === 'unassigned' ? isActive(ticket) && !ticket.assignee
      : queue === 'waiting' ? ticket.status === 'Waiting for User' : true
    return (!sla || ticketSla(ticket, now).state === sla) && (!type || (ticket.type ?? 'Incident') === type) && matchesQueue && matchesQuery && (!status || (status === 'active' ? isActive(ticket) : ticket.status === status)) && (!priority || ticket.priority === priority)
  })
  return <>
    <PageHeading title={employee ? "My requests" : "Service Desk"} description={employee ? "Submit requests and follow their status." : "Track requests and incidents from intake through resolution."}>
      <button className="button primary" onClick={newTicket}><Plus size={18} /> New ticket</button>
    </PageHeading>
    <section className="panel" aria-label="Tickets">
      {!employee && <nav aria-label="Ticket queues" className="ticket-queues">
        {queues.map(([value, name]) => <a key={value} href={queueHref(value)} aria-current={queue === value ? 'page' : undefined}>{name}</a>)}
      </nav>}
      <div className="toolbar">
        <label className="search"><Search size={17} /><input type="search" placeholder="Search tickets…" aria-label="Search tickets" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters">
          <select aria-label="Filter by status" value={status} onChange={event => filter('status', event.target.value)}>
            <option value="">All statuses</option><option value="active">Active tickets</option>{statuses.map(item => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Filter by priority" value={priority} onChange={event => filter('priority', event.target.value)}>
            <option value="">All priorities</option>{priorities.map(item => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Filter by SLA" value={sla} onChange={event => filter('sla', event.target.value)}>
            <option value="">All SLA states</option>{['On Track', 'At Risk', 'Breached', 'SLA Met'].map(item => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Filter by ticket type" value={type} onChange={event => filter('type', event.target.value)}>
            <option value="">All types</option>{ticketTypes.map(item => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {visible.length ? <div className="table-scroll"><table>
        <thead><tr><th>Ticket</th><th>Status</th><th>Priority</th><th>SLA</th><th>Requester</th><th>Assignee</th><th>Created</th></tr></thead>
        <tbody>{visible.map(ticket => <tr key={ticket.id}>
          <td><a className="table-link" href={ticketHref(ticket.id, route)}><span className="mono">{ticket.id}</span>{ticket.title}<ArrowUpRight size={14} /></a><small className="cell-caption">{ticket.type ?? 'Incident'} · {ticket.category}</small></td>
          <td><Badge>{ticket.status}</Badge></td><td><Badge>{ticket.priority}</Badge></td><td><Badge>{ticketSla(ticket, now).state}</Badge></td>
          <td>{ticket.requester}</td><td>{ticket.assignee ? <span className="person"><Avatar name={ticket.assignee} />{ticket.assignee}</span> : <span className="muted">Unassigned</span>}</td>
          <td>{dateLabel(ticket.createdAt)}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="No matching tickets">Try a different search or change the filters.</Empty>}
      <div className="table-footer" role="status">{visible.length} of {tickets.length} tickets</div>
    </section>
  </>
}

export function TicketEditor({ ticket, tickets, assets, close, save, workspace }: {
  ticket?: Ticket; tickets: Ticket[]; assets: Asset[]; close: () => void; save: (ticket: Ticket, note: string, at: string) => void | Promise<void>
  workspace?: { requester: string; assignees: string[] }
}) {
  const [validation, setValidation] = useState('')
  const [note, setNote] = useState('')
  const [pending, setPending] = useState(false)
  const [draft, setDraft] = useState<Ticket>(() => ticket ?? {
    id: '', title: '', description: '', requester: workspace?.requester ?? '', assignee: '', status: 'Open', priority: 'Medium', category: 'General Support', createdAt: '', notes: '',
  })
  const field = <K extends keyof Ticket>(key: K, value: Ticket[K]) => setDraft(previous => ({ ...previous, [key]: value }))

  const suggestions = ticket ? [] : articleSuggestions(draft.title, draft.category)
  const needsResolutionNote = (!ticket || isActive(ticket)) && !isActive(draft)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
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
    setValidation('')
    setPending(true)
    try {
      await save({
        ...draft, title: title.trim(), description: description.trim(), requester: requester.trim(),
        id: draft.id || `IT-${nextId}`, createdAt: draft.createdAt || now,
      }, note, now)
    } catch (error) {
      setValidation(error instanceof Error ? error.message : 'The ticket could not be saved.')
    } finally {
      setPending(false)
    }
  }

  return <Modal title={ticket ? 'Edit ticket' : 'New ticket'} subtitle={ticket ? `${ticket.id} · Created ${dateLabel(ticket.createdAt)}` : 'Service Desk'} close={close}>
    <form className="editor" onSubmit={submit}>
      <label>Subject<input value={draft.title} required maxLength={120} onChange={event => field('title', event.target.value)} /></label>
      <label>Description<textarea value={draft.description} required maxLength={4000} rows={3} onChange={event => field('description', event.target.value)} /></label>
      <div className="form-grid">
        {!workspace && <label>Requester<input list="employees" value={draft.requester} required maxLength={80} onChange={event => field('requester', event.target.value)} /><datalist id="employees">{employees.map(employee => <option key={employee} value={employee} />)}</datalist></label>}
        <label>Ticket type<select value={draft.type ?? 'Incident'} onChange={event => field('type', event.target.value as Ticket['type'])}>{ticketTypes.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Category<select value={draft.category} onChange={event => field('category', event.target.value as Ticket['category'])}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
        {(!workspace || ticket) && <>
          <label>Assignee<select value={draft.assignee} onChange={event => field('assignee', event.target.value)}><option value="">Unassigned</option>{(workspace?.assignees ?? technicians).map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Priority<select value={draft.priority} onChange={event => field('priority', event.target.value as Ticket['priority'])}>{priorities.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Status<select value={draft.status} onChange={event => field('status', event.target.value as Ticket['status'])}>{statuses.map(item => <option key={item}>{item}</option>)}</select></label>
        </>}
        {!workspace && <label>Linked device<select value={draft.assetId ?? ''} onChange={event => field('assetId', event.target.value || undefined)}>
          <option value="">No device</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.id} · {asset.name}{asset.employee ? ` · ${asset.employee}` : ''}</option>)}
        </select></label>}
      </div>
      {(!workspace || ticket) && <label>{needsResolutionNote ? 'Resolution note' : 'New work note'}<textarea value={note} rows={2} maxLength={4000} required={needsResolutionNote} onChange={event => setNote(event.target.value)} /></label>}
      {suggestions.length > 0 && <section className="kb-suggestions" aria-label="Suggested articles">
        <strong>Suggested articles</strong>
        {suggestions.map(article => <details key={article.id}><summary>{article.title}</summary>
          <ol className="kb-steps">{article.steps.map(step => <li key={step}>{step}</li>)}</ol>
        </details>)}
      </section>}
      {validation && <p role="alert" className="storage-error">{validation}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" type="submit" disabled={pending}>{ticket ? 'Save changes' : 'Create ticket'}</button></div>
    </form>
  </Modal>
}
