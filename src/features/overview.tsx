import type { CSSProperties } from 'react'
import { Activity as ActivityIcon, ArrowRight, ArrowUpRight, Boxes, ChartNoAxesColumn, Hourglass, ListFilter, ShieldAlert, ShieldCheck, Ticket as TicketIcon, TriangleAlert, UserRoundPlus } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Empty } from '../components/ui'
import { isActive, priorities, type DemoState } from '../model'

import { useSlaClock } from '../components/sla'
import { activeSlaBreaches, slaCompliance, ticketSla } from '../sla'
import { onboardingProgress } from '../business-rules'
import { ticketHref } from '../routes'
import { ticketHistory } from '../ticket-history'
import { dateTimeFormat, useI18n } from '../i18n'
import { recordDetail, recordLabel } from '../i18n/records'

const dayKey = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
const activityIcons = { ticket: TicketIcon, asset: Boxes, onboarding: UserRoundPlus }

export default function Overview({ data, shared = false }: { data: DemoState; shared?: boolean }) {
  const { t, formatDate, formatNumber } = useI18n()
  const text = t.overview
  const now = useSlaClock()
  const compliance = slaCompliance(data.tickets, now)
  const active = data.tickets.filter(isActive)
  const resolved = data.tickets.filter(ticket => !isActive(ticket) && ticket.resolvedAt)
  const averageHours = resolved.reduce((sum, ticket) => sum + (Date.parse(ticket.resolvedAt!) - Date.parse(ticket.createdAt)) / 3_600_000, 0) / resolved.length
  const breaches = activeSlaBreaches(data.tickets, now)
  // `local` tiles describe inventory and onboarding, which only exist in the local demo.
  const summary = [
    { label: text.openTickets, value: formatNumber(active.length), detail: text.openTicketsDetail, icon: TicketIcon, href: '#service-desk?status=active' },
    { label: text.criticalIncidents, value: formatNumber(active.filter(ticket => ticket.priority === 'Critical' && (ticket.type ?? 'Incident') === 'Incident').length), detail: text.criticalIncidentsDetail, icon: TriangleAlert, href: '#service-desk?priority=Critical&status=active&type=Incident', accent: true },
    { label: text.activeBreaches, value: formatNumber(breaches.length), detail: text.activeBreachesDetail, icon: ShieldAlert, href: '#service-desk?status=active&sla=Breached', accent: breaches.length > 0 },
    { label: text.slaCompliance, value: compliance.rate === null ? '—' : formatNumber(compliance.rate / 100, { style: 'percent' }), detail: text.slaComplianceDetail(compliance.met, compliance.total), icon: ShieldCheck },
    { label: text.averageResolution, value: resolved.length ? text.hours(formatNumber(averageHours, { minimumFractionDigits: 1, maximumFractionDigits: 1 })) : '—', detail: text.averageResolutionDetail, icon: Hourglass },
    { label: text.availableAssets, value: formatNumber(data.assets.filter(asset => asset.status === 'Available').length), detail: text.availableAssetsDetail, icon: Boxes, href: '#assets', local: true },
    { label: text.pendingOnboardings, value: formatNumber(data.onboardings.filter(entry => !onboardingProgress(entry, data.assets).done).length), detail: text.pendingOnboardingsDetail, icon: UserRoundPlus, href: '#onboarding', local: true },
  ]
  const tiles = summary.filter(tile => !shared || !tile.local)
  const resolutionDays = data.tickets.map(ticket => new Set(ticketHistory(ticket)
    .filter(event => event.kind === 'resolution').map(event => dayKey(new Date(event.at)))))
  const volume = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setDate(day.getDate() - 6 + index)
    const key = dayKey(day)
    return {
      day: formatDate(day, { weekday: 'short' }),
      date: formatDate(day),
      opened: data.tickets.filter(ticket => dayKey(new Date(ticket.createdAt)) === key).length,
      resolved: resolutionDays.filter(days => days.has(key)).length,
    }
  })
  const queue = active.filter(ticket => ticket.priority === 'High' || ticket.priority === 'Critical').sort((a, b) => priorities.indexOf(b.priority) - priorities.indexOf(a.priority) || a.createdAt.localeCompare(b.createdAt)).slice(0, 5)
  return <>
    <div className="metrics" style={{ '--metric-count': tiles.length } as CSSProperties}>{tiles.map(({ label, value, detail, icon: Icon, href, accent }) => {
      const body = <><div className="metric-top"><span className={`metric-icon ${accent ? 'accent-icon' : ''}`}><Icon size={17} /></span>{href && <ArrowUpRight size={14} />}</div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-detail">{detail}</div></>
      return href ? <a key={label} href={href} className="panel metric">{body}</a> : <div key={label} className="panel metric">{body}</div>
    })}</div>
    <div className={`overview-grid${shared ? ' shared-overview' : ''}`}>
      <section className="panel chart-panel" aria-labelledby="chart-title">
        <div className="panel-heading"><div><h2 id="chart-title"><ChartNoAxesColumn size={18} /> {text.volume}</h2><p>{text.volumeDescription}</p></div><span className="period">{text.lastSevenDays}</span></div>
        <figure aria-label={volume.map(day => text.volumeDay(day.date, day.opened, day.resolved)).join('; ')} className="chart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={volume} margin={{ left: -22, right: 12, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#292c31" strokeDasharray="4 4" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} stroke="#a1a1aa" tickMargin={10} fontSize={12} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="#a1a1aa" fontSize={12} />
              <Tooltip labelFormatter={(_, items) => items[0]?.payload.date} contentStyle={{ background: '#181a1d', border: '1px solid #383b42', borderRadius: 8 }} />
              <Area type="linear" dataKey="opened" name={text.opened} stroke="#f05a3a" strokeWidth={2} fill="#c8371d" fillOpacity={0.15} />
              <Area type="linear" dataKey="resolved" name={text.resolved} stroke="#a1a1aa" strokeDasharray="5 4" strokeWidth={2} fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </figure>
        <div className="chart-legend"><span><i /> {text.opened}</span><span><i /> {text.resolved}</span></div>
      </section>
      {!shared && <section className="panel activity-panel">
        <div className="panel-heading"><div><h2><ActivityIcon size={18} /> {text.activity}</h2><p>{text.activityDescription}</p></div></div>
        <ul className="activity-list">{data.activity.slice(0, 3).map(item => {
          const Icon = activityIcons[item.kind]
          return <li key={item.id}><span className="metric-icon"><Icon size={16} /></span><div><strong>{recordLabel(item.label, t)}</strong><p>{recordDetail(item.detail, t)}</p><time dateTime={item.at}>{formatDate(item.at, dateTimeFormat)}</time></div></li>
        })}</ul>
      </section>}
    </div>
    <section className="panel">
      <div className="panel-heading"><div><h2><ListFilter size={18} /> {text.queue}</h2><p>{text.queueDescription}</p></div><a className="button secondary" href="#service-desk">{text.viewAll} <ArrowRight size={16} /></a></div>
      {queue.length ? <div className="table-scroll"><table><thead><tr><th>{t.tickets.ticket}</th><th>{t.tickets.priority}</th><th>{t.tickets.status}</th><th>{t.tickets.sla}</th><th>{t.tickets.assignee}</th></tr></thead>
        <tbody>{queue.map(ticket => {
          const slaState = ticketSla(ticket, now).state
          return <tr key={ticket.id}><td><a className="table-link" href={ticketHref(ticket.id)}><span className="mono">{ticket.id}</span>{ticket.title}</a></td><td><Badge value={ticket.priority}>{t.priority[ticket.priority]}</Badge></td><td><Badge value={ticket.status}>{t.status[ticket.status]}</Badge></td><td><Badge value={slaState}>{t.sla[slaState]}</Badge></td><td>{ticket.assignee || t.common.unassigned}</td></tr>
        })}</tbody>
      </table></div> : <Empty title={text.queueEmpty}>{text.queueEmptyDetail}</Empty>}
    </section>
  </>
}
