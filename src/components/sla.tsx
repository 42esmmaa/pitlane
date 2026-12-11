import { useEffect, useState } from 'react'
import { Badge } from './ui'
import { dateLabel, type Ticket } from '../model'
import { ticketSla } from '../sla'

export function useSlaClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

const dateFormat = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } as const

export function SlaDetails({ ticket, now }: { ticket: Ticket; now: number }) {
  const sla = ticketSla(ticket, now)
  return <section className="panel detail-section">
    <h2>Service level <Badge>{sla.state}</Badge></h2>
    <dl className="detail-fields">
      <div><dt>Response deadline</dt><dd>{dateLabel(new Date(sla.response.deadline).toISOString(), dateFormat)}</dd></div>
      <div><dt>First response</dt><dd>{ticket.firstResponseAt ? dateLabel(ticket.firstResponseAt, dateFormat) : 'Awaiting public reply'}</dd></div>
      <div><dt>Resolution deadline</dt><dd>{dateLabel(new Date(sla.resolution.deadline).toISOString(), dateFormat)}</dd></div>
      <div><dt>Resolved at</dt><dd>{ticket.resolvedAt ? dateLabel(ticket.resolvedAt, dateFormat) : 'Awaiting resolution'}</dd></div>
    </dl>
    <ul className="sla-targets">
      {(['response', 'resolution'] as const).map(name => {
        const phase = sla[name]
        const minutes = Math.ceil(Math.abs(phase.remaining) / 60_000)
        const duration = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`
        const detail = phase.doneAt ? (phase.remaining < 0 ? `${duration} late` : 'Recorded')
          : ticket.resolvedAt ? 'No timestamp at closure'
          : phase.remaining < 0 ? `${duration} overdue` : `${duration} remaining`
        return <li key={name}><span>{name} · {detail}</span><Badge>{phase.state}</Badge></li>
      })}
    </ul>
  </section>
}
