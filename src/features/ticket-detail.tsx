import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Clock3, Pencil } from 'lucide-react'
import { Badge, Empty, PageHeading } from '../components/ui'
import { dateLabel, type Asset, type Ticket } from '../model'
import { SlaDetails, useSlaClock } from '../components/sla'
import { assetHref } from '../routes'
import { ticketHistory } from '../ticket-history'

export function TicketDetail({ ticket, asset, back, edit, addNote, showAsset = true }: {
  ticket?: Ticket; asset?: Asset; showAsset?: boolean; back: string; edit?: (ticket: Ticket) => void; addNote?: (ticket: Ticket, note: string, visibility: 'internal' | 'public') => void | Promise<void>
}) {
  const now = useSlaClock()
  const [visibility, setVisibility] = useState<'internal' | 'public'>('internal')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (!ticket) return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> Back to Service Desk</a>
    <div className="panel"><Empty title="Ticket not found">This ticket is unavailable in this workspace.</Empty></div>
  </>

  const current = ticket
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!addNote || pending) return
    if (!note.trim()) {
      setError('Enter a work note.')
      return
    }
    setPending(true)
    setError('')
    try {
      await addNote(current, note, visibility)
      setNote('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The work note could not be saved.')
    } finally {
      setPending(false)
    }
  }

  return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> Back to Service Desk</a>
    <PageHeading title={ticket.title} description={`${ticket.id} · Created ${dateLabel(ticket.createdAt)}`}>
      {edit && <button className="button primary" onClick={() => edit(ticket)}><Pencil size={15} /> Edit ticket</button>}
    </PageHeading>
    <div className="detail-grid">
      <div className="detail-stack">
        <section className="panel detail-section">
          <h2>Description</h2><p className="detail-text">{ticket.description}</p>
        </section>
        <section className="panel detail-section">
          <h2><Clock3 size={17} /> Ticket history</h2>
          {addNote && <form className="note-form" onSubmit={submit}>
            <label>Message visibility<select value={visibility} onChange={event => setVisibility(event.target.value as typeof visibility)}>
              <option value="internal">Internal note</option><option value="public">Public reply</option>
            </select></label>
            <label htmlFor="work-note">{visibility === 'public' ? 'Public reply' : 'New work note'}</label>
            <textarea id="work-note" required maxLength={4000} rows={3} value={note} onChange={event => { setNote(event.target.value); setError('') }} />
            {error && <p role="alert" className="storage-error">{error}</p>}
            <button type="submit" className="button secondary" disabled={pending}>{visibility === 'public' ? 'Send reply' : 'Add note'}</button>
          </form>}
          <ol className="timeline" aria-label="Ticket events">
            {[...ticketHistory(ticket)].reverse().map(entry => <li key={entry.id}>
              <div><strong>{entry.label}</strong><time dateTime={entry.at}>{dateLabel(entry.at, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>
              {entry.detail && <p className="detail-text">{entry.detail}</p>}
            </li>)}
          </ol>
        </section>
      </div>
      <div className="detail-stack"><section className="panel detail-section">
        <h2>Ticket details</h2>
        <dl className="detail-fields">
          <div><dt>Status</dt><dd><Badge>{ticket.status}</Badge></dd></div>
          <div><dt>Priority</dt><dd><Badge>{ticket.priority}</Badge></dd></div>
          <div><dt>Requester</dt><dd>{ticket.requester}</dd></div>
          <div><dt>Assignee</dt><dd>{ticket.assignee || 'Unassigned'}</dd></div>
          <div><dt>Type</dt><dd>{ticket.type ?? 'Incident'}</dd></div>
          <div><dt>Category</dt><dd>{ticket.category}</dd></div>
          {showAsset && <div><dt>Linked device</dt><dd>{asset
            ? <a className="table-link" href={assetHref(asset.id)}>{asset.id} · {asset.name}<ArrowUpRight size={14} /></a>
            : ticket.assetId ? `${ticket.assetId} · Unavailable` : 'No device linked'}</dd></div>}
        </dl>
      </section><SlaDetails ticket={ticket} now={now} /></div>
    </div>
  </>
}
