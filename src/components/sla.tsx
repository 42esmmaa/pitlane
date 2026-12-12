import { useEffect, useState } from 'react'
import { Badge } from './ui'
import type { Ticket } from '../model'
import { ticketSla } from '../sla'
import { dateTimeFormat, useI18n } from '../i18n'

export function useSlaClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

export function SlaDetails({ ticket, now }: { ticket: Ticket; now: number }) {
  const { t, formatDate } = useI18n()
  const sla = ticketSla(ticket, now)
  const text = t.serviceLevel
  return <section className="panel detail-section">
    <h2>{text.title} <Badge value={sla.state}>{t.sla[sla.state]}</Badge></h2>
    <dl className="detail-fields">
      <div><dt>{text.responseDeadline}</dt><dd>{formatDate(sla.response.deadline, dateTimeFormat)}</dd></div>
      <div><dt>{text.firstResponse}</dt><dd>{ticket.firstResponseAt ? formatDate(ticket.firstResponseAt, dateTimeFormat) : text.awaitingReply}</dd></div>
      <div><dt>{text.resolutionDeadline}</dt><dd>{formatDate(sla.resolution.deadline, dateTimeFormat)}</dd></div>
      <div><dt>{text.resolvedAt}</dt><dd>{ticket.resolvedAt ? formatDate(ticket.resolvedAt, dateTimeFormat) : text.awaitingResolution}</dd></div>
    </dl>
    <ul className="sla-targets">
      {(['response', 'resolution'] as const).map(name => {
        const phase = sla[name]
        const minutes = Math.ceil(Math.abs(phase.remaining) / 60_000)
        const duration = text.duration(Math.floor(minutes / 60), minutes % 60)
        const detail = phase.doneAt ? (phase.remaining < 0 ? text.late(duration) : text.recorded)
          : ticket.resolvedAt ? text.noTimestamp
          : phase.remaining < 0 ? text.overdue(duration) : text.remaining(duration)
        return <li key={name}><span>{text[name]} · {detail}</span><Badge value={phase.state}>{t.sla[phase.state]}</Badge></li>
      })}
    </ul>
  </section>
}
