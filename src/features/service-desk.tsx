import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Plus, Search } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { categories, employees, isActive, priorities, statuses, technicians, ticketTypes, type Asset, type Ticket } from '../model'

import { useSlaClock } from '../components/sla'
import { articleSuggestions } from '../knowledge'
import { ticketSla, type SlaState } from '../sla'
import { useI18n } from '../i18n'
import { ticketHref } from '../routes'

const slaStates: SlaState[] = ['On Track', 'At Risk', 'Breached', 'SLA Met']

export function ServiceDesk({ route, tickets, newTicket, query, setQuery, operator = 'Alex Morgan', employee = false }: {
  route: string; tickets: Ticket[]; newTicket: () => void; query: string; setQuery: (query: string) => void; operator?: string; employee?: boolean
}) {
  const { t, formatDate } = useI18n()
  const now = useSlaClock()
  const filters = new URLSearchParams(route.split('?')[1])
  const status = filters.get('status') ?? ''
  const sla = filters.get('sla') ?? ''
  const type = filters.get('type') ?? ''
  const priority = filters.get('priority') ?? ''
  const queue = employee ? '' : filters.get('queue') ?? ''
  const queues = [
    ['', t.tickets.allTickets],
    ['mine', t.tickets.myQueue],
    ['unassigned', t.common.unassigned],
    ['waiting', t.tickets.waiting],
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
    <PageHeading title={employee ? t.shell.myRequests : t.shell.pages['service-desk']} description={employee ? t.tickets.myRequestsDescription : t.tickets.serviceDeskDescription}>
      <button className="button primary" onClick={newTicket}><Plus size={18} /> {t.common.newTicket}</button>
    </PageHeading>
    <section className="panel" aria-label={t.tickets.label}>
      {!employee && <nav aria-label={t.tickets.queues} className="ticket-queues">
        {queues.map(([value, name]) => <a key={value} href={queueHref(value)} aria-current={queue === value ? 'page' : undefined}>{name}</a>)}
      </nav>}
      <div className="toolbar">
        <label className="search"><Search size={17} /><input type="search" placeholder={t.tickets.searchPlaceholder} aria-label={t.tickets.search} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters">
          <select aria-label={t.tickets.filterStatus} value={status} onChange={event => filter('status', event.target.value)}>
            <option value="">{t.tickets.allStatuses}</option><option value="active">{t.tickets.activeTickets}</option>{statuses.map(item => <option key={item} value={item}>{t.status[item]}</option>)}
          </select>
          <select aria-label={t.tickets.filterPriority} value={priority} onChange={event => filter('priority', event.target.value)}>
            <option value="">{t.tickets.allPriorities}</option>{priorities.map(item => <option key={item} value={item}>{t.priority[item]}</option>)}
          </select>
          <select aria-label={t.tickets.filterSla} value={sla} onChange={event => filter('sla', event.target.value)}>
            <option value="">{t.tickets.allSla}</option>{slaStates.map(item => <option key={item} value={item}>{t.sla[item]}</option>)}
          </select>
          <select aria-label={t.tickets.filterType} value={type} onChange={event => filter('type', event.target.value)}>
            <option value="">{t.tickets.allTypes}</option>{ticketTypes.map(item => <option key={item} value={item}>{t.ticketType[item]}</option>)}
          </select>
        </div>
      </div>
      {visible.length ? <div className="table-scroll"><table>
        <thead><tr><th>{t.tickets.ticket}</th><th>{t.tickets.status}</th><th>{t.tickets.priority}</th><th>{t.tickets.sla}</th><th>{t.tickets.requester}</th><th>{t.tickets.assignee}</th><th>{t.tickets.created}</th></tr></thead>
        <tbody>{visible.map(ticket => {
          const slaState = ticketSla(ticket, now).state
          return <tr key={ticket.id}>
            <td><a className="table-link" href={ticketHref(ticket.id, route)}><span className="mono">{ticket.id}</span>{ticket.title}<ArrowUpRight size={14} /></a><small className="cell-caption">{t.ticketType[ticket.type ?? 'Incident']} · {t.category[ticket.category]}</small></td>
            <td><Badge value={ticket.status}>{t.status[ticket.status]}</Badge></td><td><Badge value={ticket.priority}>{t.priority[ticket.priority]}</Badge></td><td><Badge value={slaState}>{t.sla[slaState]}</Badge></td>
            <td>{ticket.requester}</td><td>{ticket.assignee ? <span className="person"><Avatar name={ticket.assignee} />{ticket.assignee}</span> : <span className="muted">{t.common.unassigned}</span>}</td>
            <td>{formatDate(ticket.createdAt)}</td>
          </tr>
        })}</tbody>
      </table></div> : <Empty title={t.tickets.empty}>{t.tickets.emptyDetail}</Empty>}
      <div className="table-footer" role="status">{t.tickets.count(visible.length, tickets.length)}</div>
    </section>
  </>
}

export function TicketEditor({ ticket, tickets, assets, close, save, workspace }: {
  ticket?: Ticket; tickets: Ticket[]; assets: Asset[]; close: () => void; save: (ticket: Ticket, note: string, at: string) => void | Promise<void>
  workspace?: { requester: string; assignees: string[] }
}) {
  const { t, formatDate, locale } = useI18n()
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
      setValidation(t.tickets.validationRequired)
      return
    }
    if (needsResolutionNote && !note.trim()) {
      setValidation(t.tickets.validationResolution)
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
      setValidation(error instanceof Error ? error.message : t.tickets.saveFailed)
    } finally {
      setPending(false)
    }
  }

  return <Modal title={ticket ? t.tickets.editTicket : t.common.newTicket} subtitle={ticket ? t.tickets.createdOn(ticket.id, formatDate(ticket.createdAt)) : t.shell.pages['service-desk']} close={close}>
    <form className="editor" onSubmit={submit}>
      <label>{t.tickets.subject}<input value={draft.title} required maxLength={120} onChange={event => field('title', event.target.value)} /></label>
      <label>{t.tickets.description}<textarea value={draft.description} required maxLength={4000} rows={3} onChange={event => field('description', event.target.value)} /></label>
      <div className="form-grid">
        {!workspace && <label>{t.tickets.requester}<input list="employees" value={draft.requester} required maxLength={80} onChange={event => field('requester', event.target.value)} /><datalist id="employees">{employees.map(employee => <option key={employee} value={employee} />)}</datalist></label>}
        <label>{t.tickets.type}<select value={draft.type ?? 'Incident'} onChange={event => field('type', event.target.value as Ticket['type'])}>{ticketTypes.map(item => <option key={item} value={item}>{t.ticketType[item]}</option>)}</select></label>
        <label>{t.tickets.category}<select value={draft.category} onChange={event => field('category', event.target.value as Ticket['category'])}>{categories.map(item => <option key={item} value={item}>{t.category[item]}</option>)}</select></label>
        {(!workspace || ticket) && <>
          <label>{t.tickets.assignee}<select value={draft.assignee} onChange={event => field('assignee', event.target.value)}><option value="">{t.common.unassigned}</option>{(workspace?.assignees ?? technicians).map(item => <option key={item}>{item}</option>)}</select></label>
          <label>{t.tickets.priority}<select value={draft.priority} onChange={event => field('priority', event.target.value as Ticket['priority'])}>{priorities.map(item => <option key={item} value={item}>{t.priority[item]}</option>)}</select></label>
          <label>{t.tickets.status}<select value={draft.status} onChange={event => field('status', event.target.value as Ticket['status'])}>{statuses.map(item => <option key={item} value={item}>{t.status[item]}</option>)}</select></label>
        </>}
        {!workspace && <label>{t.tickets.linkedDevice}<select value={draft.assetId ?? ''} onChange={event => field('assetId', event.target.value || undefined)}>
          <option value="">{t.tickets.noDevice}</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.id} · {asset.name}{asset.employee ? ` · ${asset.employee}` : ''}</option>)}
        </select></label>}
      </div>
      {(!workspace || ticket) && <label>{needsResolutionNote ? t.tickets.resolutionNote : t.tickets.newWorkNote}<textarea value={note} rows={2} maxLength={4000} required={needsResolutionNote} onChange={event => setNote(event.target.value)} /></label>}
      {suggestions.length > 0 && <section className="kb-suggestions" aria-label={t.tickets.suggested}>
        <strong>{t.tickets.suggested}</strong>
        {suggestions.map(article => {
          const text = article.text[locale]
          return <details key={article.id}><summary>{text.title}</summary>
            <ol className="kb-steps">{text.steps.map(step => <li key={step}>{step}</li>)}</ol>
          </details>
        })}
      </section>}
      {validation && <p role="alert" className="storage-error">{validation}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>{t.common.cancel}</button><button className="button primary" type="submit" disabled={pending}>{ticket ? t.common.saveChanges : t.tickets.createTicket}</button></div>
    </form>
  </Modal>
}
