import { Activity as ActivityIcon, ArrowRight, ArrowUpRight, Boxes, ChartNoAxesColumn, Clock3, ListFilter, Ticket as TicketIcon, TriangleAlert, UserRoundPlus } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Empty } from '../components/ui'
import { dateLabel, isActive, priorities, type DemoState } from '../model'

import { useSlaClock } from '../components/sla'
import { slaCompliance, ticketSla } from '../sla'
import { onboardingProgress } from '../business-rules'
import { ticketHref } from '../routes'
import { ticketHistory } from '../ticket-history'

const dayKey = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
const activityIcons = { ticket: TicketIcon, asset: Boxes, onboarding: UserRoundPlus }

export default function Overview({ data, shared = false }: { data: DemoState; shared?: boolean }) {
  const now = useSlaClock()
  const compliance = slaCompliance(data.tickets, now)
  const active = data.tickets.filter(isActive)
  const resolved = data.tickets.filter(ticket => !isActive(ticket) && ticket.resolvedAt)
  const averageHours = resolved.reduce((sum, ticket) => sum + (Date.parse(ticket.resolvedAt!) - Date.parse(ticket.createdAt)) / 3_600_000, 0) / resolved.length
  const summary = [
    { label: 'Open Tickets', value: active.length, detail: 'Across active statuses', icon: TicketIcon, href: '#service-desk?status=active' },
    { label: 'Critical Incidents', value: active.filter(ticket => ticket.priority === 'Critical' && (ticket.type ?? 'Incident') === 'Incident').length, detail: 'Critical priority · active', icon: TriangleAlert, href: '#service-desk?priority=Critical&status=active&type=Incident' },
    { label: 'Average Resolution Time', value: resolved.length ? `${averageHours.toFixed(1)} h` : '—', detail: 'Resolved and closed tickets', icon: Clock3 },
    { label: 'SLA Compliance', value: compliance.rate === null ? '—' : `${compliance.rate}%`, detail: `${compliance.met} of ${compliance.total} closed or resolved`, icon: Clock3 },
    { label: 'Available IT Assets', value: data.assets.filter(asset => asset.status === 'Available').length, detail: 'Ready to assign', icon: Boxes, href: '#assets' },
    { label: 'Pending Onboardings', value: data.onboardings.filter(entry => !onboardingProgress(entry, data.assets).done).length, detail: 'With tasks remaining', icon: UserRoundPlus, href: '#onboarding' },
  ]
  const resolutionDays = data.tickets.map(ticket => new Set(ticketHistory(ticket)
    .filter(event => event.kind === 'resolution').map(event => dayKey(new Date(event.at)))))
  const volume = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setDate(day.getDate() - 6 + index)
    const key = dayKey(day)
    return {
      day: dateLabel(day.toISOString(), { weekday: 'short' }),
      date: dateLabel(day.toISOString()),
      opened: data.tickets.filter(ticket => dayKey(new Date(ticket.createdAt)) === key).length,
      resolved: resolutionDays.filter(days => days.has(key)).length,
    }
  })
  const queue = active.filter(ticket => ticket.priority === 'High' || ticket.priority === 'Critical').sort((a, b) => priorities.indexOf(b.priority) - priorities.indexOf(a.priority) || a.createdAt.localeCompare(b.createdAt)).slice(0, 5)
  return <>
    <div className="metrics">{(shared ? summary.slice(0, 4) : summary).map(({ label, value, detail, icon: Icon, href }, index) => {
      const body = <><div className="metric-top"><span className={`metric-icon ${index === 1 ? 'accent-icon' : ''}`}><Icon size={17} /></span>{href && <ArrowUpRight size={14} />}</div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-detail">{detail}</div></>
      return href ? <a key={label} href={href} className="panel metric">{body}</a> : <div key={label} className="panel metric">{body}</div>
    })}</div>
    <div className={`overview-grid${shared ? ' shared-overview' : ''}`}>
      <section className="panel chart-panel" aria-labelledby="chart-title">
        <div className="panel-heading"><div><h2 id="chart-title"><ChartNoAxesColumn size={18} /> Ticket Volume</h2><p>Tickets opened and resolved per day</p></div><span className="period">Last 7 days</span></div>
        <figure aria-label={volume.map(day => `${day.date}: ${day.opened} opened, ${day.resolved} resolved`).join('; ')} className="chart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={volume} margin={{ left: -22, right: 12, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#292c31" strokeDasharray="4 4" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} stroke="#a1a1aa" tickMargin={10} fontSize={12} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="#a1a1aa" fontSize={12} />
              <Tooltip labelFormatter={(_, items) => items[0]?.payload.date} contentStyle={{ background: '#181a1d', border: '1px solid #383b42', borderRadius: 8 }} />
              <Area type="linear" dataKey="opened" name="Opened" stroke="#f04559" strokeWidth={2} fill="#d5001c" fillOpacity={0.15} />
              <Area type="linear" dataKey="resolved" name="Resolved" stroke="#a1a1aa" strokeDasharray="5 4" strokeWidth={2} fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </figure>
        <div className="chart-legend"><span><i /> Opened</span><span><i /> Resolved</span></div>
      </section>
      {!shared && <section className="panel activity-panel">
        <div className="panel-heading"><div><h2><ActivityIcon size={18} /> Recent Activity</h2><p>Latest changes in the workspace</p></div></div>
        <ul className="activity-list">{data.activity.slice(0, 3).map(item => {
          const Icon = activityIcons[item.kind]
          return <li key={item.id}><span className="metric-icon"><Icon size={16} /></span><div><strong>{item.label}</strong><p>{item.detail}</p><time dateTime={item.at}>{dateLabel(item.at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div></li>
        })}</ul>
      </section>}
    </div>
    <section className="panel">
      <div className="panel-heading"><div><h2><ListFilter size={18} /> Priority Queue</h2><p>Active critical and high-priority tickets</p></div><a className="button secondary" href="#service-desk">View all tickets <ArrowRight size={16} /></a></div>
      {queue.length ? <div className="table-scroll"><table><thead><tr><th>Ticket</th><th>Priority</th><th>Status</th><th>SLA</th><th>Assignee</th></tr></thead>
        <tbody>{queue.map(ticket => <tr key={ticket.id}><td><a className="table-link" href={ticketHref(ticket.id)}><span className="mono">{ticket.id}</span>{ticket.title}</a></td><td><Badge>{ticket.priority}</Badge></td><td><Badge>{ticket.status}</Badge></td><td><Badge>{ticketSla(ticket, now).state}</Badge></td><td>{ticket.assignee || 'Unassigned'}</td></tr>)}</tbody>
      </table></div> : <Empty title="Priority queue is clear">New active high-priority and critical tickets will appear here.</Empty>}
    </section>
  </>
}
