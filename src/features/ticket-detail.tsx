import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Clock3, Pencil } from 'lucide-react'
import { Badge, Empty, PageHeading } from '../components/ui'
import { dateLabel, type Asset, type Ticket } from '../model'
import { assetHref } from '../routes'
import { ticketHistory } from '../ticket-history'

export function TicketDetail({ ticket, asset, back, edit, addNote }: {
  ticket?: Ticket; asset?: Asset; back: string; edit: (ticket: Ticket) => void; addNote: (ticket: Ticket, note: string) => void
}) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  if (!ticket) return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> Back to Service Desk</a>
    <div className="panel"><Empty title="Ticket not found">This ticket is unavailable in this workspace.</Empty></div>
  </>

  const current = ticket
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!note.trim()) {
      setError('Enter a work note.')
      return
    }
    addNote(current, note)
    setNote('')
    setError('')
  }

  return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> Back to Service Desk</a>
    <PageHeading title={ticket.title} description={`${ticket.id} · Created ${dateLabel(ticket.createdAt)}`}>
      <button className="button primary" onClick={() => edit(ticket)}><Pencil size={15} /> Edit ticket</button>
    </PageHeading>
    <div className="detail-grid">
      <div className="detail-stack">
        <section className="panel detail-section">
          <h2>Description</h2><p className="detail-text">{ticket.description}</p>
        </section>
        <section className="panel detail-section">
          <h2><Clock3 size={17} /> Ticket history</h2>
          <form className="note-form" onSubmit={submit}>
            <label htmlFor="work-note">New work note</label>
            <textarea id="work-note" required maxLength={4000} rows={3} value={note} onChange={event => { setNote(event.target.value); setError('') }} />
            {error && <p role="alert" className="storage-error">{error}</p>}
            <button type="submit" className="button secondary">Add note</button>
          </form>
          <ol className="timeline" aria-label="Ticket events">
            {[...ticketHistory(ticket)].reverse().map(entry => <li key={entry.id}>
              <div><strong>{entry.label}</strong><time dateTime={entry.at}>{dateLabel(entry.at, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>
              {entry.detail && <p className="detail-text">{entry.detail}</p>}
            </li>)}
          </ol>
        </section>
      </div>
      <section className="panel detail-section">
        <h2>Ticket details</h2>
        <dl className="detail-fields">
          <div><dt>Status</dt><dd><Badge>{ticket.status}</Badge></dd></div>
          <div><dt>Priority</dt><dd><Badge>{ticket.priority}</Badge></dd></div>
          <div><dt>Requester</dt><dd>{ticket.requester}</dd></div>
          <div><dt>Assignee</dt><dd>{ticket.assignee || 'Unassigned'}</dd></div>
          <div><dt>Category</dt><dd>{ticket.category}</dd></div>
          <div><dt>Linked device</dt><dd>{asset
            ? <a className="table-link" href={assetHref(asset.id)}>{asset.id} · {asset.name}<ArrowUpRight size={14} /></a>
            : ticket.assetId ? `${ticket.assetId} · Unavailable` : 'No device linked'}</dd></div>
        </dl>
      </section>
    </div>
  </>
}
