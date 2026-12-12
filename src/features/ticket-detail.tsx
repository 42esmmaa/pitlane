import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Clock3, Pencil } from 'lucide-react'
import { Badge, Empty, PageHeading } from '../components/ui'
import type { Asset, Ticket } from '../model'
import { SlaDetails, useSlaClock } from '../components/sla'
import { assetHref } from '../routes'
import { ticketHistory } from '../ticket-history'
import { useI18n } from '../i18n'
import { eventDetail, recordLabel } from '../i18n/records'

export function TicketDetail({ ticket, asset, back, edit, addNote, showAsset = true }: {
  ticket?: Ticket; asset?: Asset; showAsset?: boolean; back: string; edit?: (ticket: Ticket) => void; addNote?: (ticket: Ticket, note: string, visibility: 'internal' | 'public') => void | Promise<void>
}) {
  const { t, formatDate } = useI18n()
  const now = useSlaClock()
  const [visibility, setVisibility] = useState<'internal' | 'public'>('internal')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (!ticket) return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> {t.tickets.back}</a>
    <div className="panel"><Empty title={t.tickets.notFound}>{t.tickets.notFoundDetail}</Empty></div>
  </>

  const current = ticket
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!addNote || pending) return
    if (!note.trim()) {
      setError(t.tickets.enterNote)
      return
    }
    setPending(true)
    setError('')
    try {
      await addNote(current, note, visibility)
      setNote('')
    } catch (error) {
      setError(error instanceof Error ? error.message : t.tickets.noteFailed)
    } finally {
      setPending(false)
    }
  }

  return <>
    <a className="detail-back" href={back}><ArrowLeft size={16} /> {t.tickets.back}</a>
    <PageHeading title={ticket.title} description={t.tickets.createdOn(ticket.id, formatDate(ticket.createdAt))}>
      {edit && <button className="button primary" onClick={() => edit(ticket)}><Pencil size={15} /> {t.tickets.editTicket}</button>}
    </PageHeading>
    <div className="detail-grid">
      <div className="detail-stack">
        <section className="panel detail-section">
          <h2>{t.tickets.description}</h2><p className="detail-text">{ticket.description}</p>
        </section>
        <section className="panel detail-section">
          <h2><Clock3 size={17} /> {t.tickets.history}</h2>
          {addNote && <form className="note-form" onSubmit={submit}>
            <label>{t.tickets.visibility}<select value={visibility} onChange={event => setVisibility(event.target.value as typeof visibility)}>
              <option value="internal">{t.tickets.internalNote}</option><option value="public">{t.tickets.publicReply}</option>
            </select></label>
            <label htmlFor="work-note">{visibility === 'public' ? t.tickets.publicReply : t.tickets.newWorkNote}</label>
            <textarea id="work-note" required maxLength={4000} rows={3} value={note} onChange={event => { setNote(event.target.value); setError('') }} />
            {error && <p role="alert" className="storage-error">{error}</p>}
            <button type="submit" className="button secondary" disabled={pending}>{visibility === 'public' ? t.tickets.sendReply : t.tickets.addNote}</button>
          </form>}
          <ol className="timeline" aria-label={t.tickets.events}>
            {[...ticketHistory(ticket)].reverse().map(entry => {
              const detail = eventDetail(entry, t)
              return <li key={entry.id}>
                <div><strong>{recordLabel(entry.label, t)}</strong><time dateTime={entry.at}>{formatDate(entry.at, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>
                {detail && <p className="detail-text">{detail}</p>}
              </li>
            })}
          </ol>
        </section>
      </div>
      <div className="detail-stack"><section className="panel detail-section">
        <h2>{t.tickets.details}</h2>
        <dl className="detail-fields">
          <div><dt>{t.tickets.status}</dt><dd><Badge value={ticket.status}>{t.status[ticket.status]}</Badge></dd></div>
          <div><dt>{t.tickets.priority}</dt><dd><Badge value={ticket.priority}>{t.priority[ticket.priority]}</Badge></dd></div>
          <div><dt>{t.tickets.requester}</dt><dd>{ticket.requester}</dd></div>
          <div><dt>{t.tickets.assignee}</dt><dd>{ticket.assignee || t.common.unassigned}</dd></div>
          <div><dt>{t.tickets.type}</dt><dd>{t.ticketType[ticket.type ?? 'Incident']}</dd></div>
          <div><dt>{t.tickets.category}</dt><dd>{t.category[ticket.category]}</dd></div>
          {showAsset && <div><dt>{t.tickets.linkedDevice}</dt><dd>{asset
            ? <a className="table-link" href={assetHref(asset.id)}>{asset.id} · {asset.name}<ArrowUpRight size={14} /></a>
            : ticket.assetId ? t.tickets.unavailable(ticket.assetId) : t.tickets.noDeviceLinked}</dd></div>}
        </dl>
      </section><SlaDetails ticket={ticket} now={now} /></div>
    </div>
  </>
}
