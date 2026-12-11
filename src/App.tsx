import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Boxes, ChevronRight, LayoutGrid, PanelTop, Plus, Settings, Ticket as TicketIcon, UserRoundPlus } from 'lucide-react'
import { Avatar, Modal, PageHeading } from './components/ui'
import { assetChangeError, onboardingProgress } from './business-rules'
import { type Asset, type Ticket } from './model'
import { createDemo } from './demo'
import { useDemo } from './store'
import { ServiceDesk, TicketEditor } from './features/service-desk'
import { AssetDetail, Assets } from './features/assets'
import { KnowledgeBase } from './features/knowledge-base'
import { Onboardings } from './features/onboarding'
import { TicketDetail } from './features/ticket-detail'
import { ticketHref } from './routes'
import { employeeTicket, recordTicketUpdate } from './ticket-history'

const Overview = lazy(() => import('./features/overview'))
const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'service-desk', label: 'Service Desk', icon: TicketIcon },
  { id: 'assets', label: 'IT Assets', icon: Boxes },
  { id: 'onboarding', label: 'Onboarding', icon: UserRoundPlus },
  { id: 'knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const
type Page = typeof pages[number]['id']
const currentPage = (route: string): Page => pages.find(item => '#' + item.id === route.split(/[/?]/)[0])?.id ?? 'overview'

export default function App() {
  const { data, error, save } = useDemo()
  const [route, setRoute] = useState(location.hash)
  const [employee, setEmployee] = useState(false)
  const requestedPage = currentPage(route)
  const page = employee && (requestedPage === 'overview' || requestedPage === 'settings') ? 'service-desk' : requestedPage
  const detailId = route.split('?')[0].split('/')[1]
  const search = route.split('?')[1]
  const ticketList = '#service-desk' + (search ? '?' + search : '')
  const tickets = employee ? data.tickets.filter(ticket => ticket.requester === 'Maya Reed').map(employeeTicket) : data.tickets
  const assets = employee ? data.assets.filter(asset => asset.employee === 'Maya Reed') : data.assets
  const onboardings = employee ? data.onboardings.filter(entry => entry.employee === 'Maya Reed') : data.onboardings
  const selectedTicket = tickets.find(ticket => ticket.id === detailId)
  const [resetOpen, setResetOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<{ ticket?: Ticket } | null>(null)
  useEffect(() => {
    const update = () => setRoute(location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  const label = pages.find(item => item.id === page)?.label
  const newTicket = () => setEditor({})

  function saveTicket(ticket: Ticket, note: string, at: string, visibility: 'internal' | 'public' = 'internal') {
    const previous = data.tickets.find(item => item.id === ticket.id)
    const updated = recordTicketUpdate(ticket, previous, at, note, visibility)
    save({
      ...data,
      tickets: previous ? data.tickets.map(item => item.id === ticket.id ? updated : item) : [updated, ...data.tickets],
    }, {
      kind: 'ticket',
      label: !previous ? 'Ticket created' : visibility === 'public' ? 'Public reply posted' : previous.status !== ticket.status ? `Ticket moved to ${ticket.status}` : 'Ticket updated',
      detail: `${ticket.id} · ${ticket.title}`,
    })
    setEditor(null)
    if (!previous) location.hash = ticketHref(ticket.id, page === 'service-desk' ? route : '')
  }

  function saveAsset(asset: Asset) {
    const previous = data.assets.find(item => item.id === asset.id)
    const invalid = assetChangeError(asset, previous)
    if (invalid) return invalid
    if (!asset.name || !asset.location || !asset.serial) return 'Enter a device name, location and serial number.'
    if (data.assets.some(item => item.id !== asset.id && asset.serial?.toLowerCase() === (item.serial || `PIT-${item.id}`).toLowerCase())) {
      return 'That serial number is already in use.'
    }
    const nextId = Math.max(20, ...data.assets.map(item => Number(item.id.slice(4)) || 0)) + 1
    const format = (item: Asset) => `${item.status}${item.employee ? ' · ' + item.employee : ''}`
    const updated = {
      ...asset,
      id: previous?.id ?? `AST-${String(nextId).padStart(3, '0')}`,
      history: previous && format(previous) === format(asset) ? previous.history
        : [...(previous?.history ?? []), { at: new Date().toISOString(), from: previous ? format(previous) : 'Created', to: format(asset) }],
    }
    const assets = previous ? data.assets.map(item => item.id === updated.id ? updated : item) : [...data.assets, updated]
    const affected = data.onboardings.filter(entry =>
      onboardingProgress(entry, assets).laptopBlocked !== onboardingProgress(entry, data.assets).laptopBlocked,
    )
    const onboardings = data.onboardings.map(entry => affected.includes(entry) && onboardingProgress(entry, assets).laptopBlocked
      ? { ...entry, tasks: entry.tasks.map((done, index) => index === 1 ? false : done) } : entry)

    save({ ...data, assets, onboardings }, {
      kind: 'asset',
      label: !previous ? 'Asset added' : asset.employee !== previous.employee && asset.employee ? 'Asset assigned' : 'Asset updated',
      detail: [`${updated.id} · ${asset.employee || asset.status}`, ...affected.map(entry =>
        `${entry.employee}: laptop requirement ${onboardingProgress(entry, assets).laptopBlocked ? 'blocked' : 'satisfied'}`,
      )].join(' · '),
    })
    return ''
  }

  return <div className="shell">
    <a className="skip-link" href="#main-content" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href={employee ? "#service-desk" : "#overview"} aria-label="PITLANE home">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="wordmark">PIT<span>LANE</span></span>
      </a>
      <div className="nav-section">Workspace</div>
      <nav aria-label="Workspace">{pages.filter(item => !employee || !['overview', 'settings'].includes(item.id)).map(({ id, label, icon: Icon }) =>
        <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
          <Icon size={18} /><span>{employee && id === "service-desk" ? "My requests" : label}</span>{page === id && <ChevronRight className="nav-chevron" size={14} />}
        </a>
      )}</nav>
      <div className="sidebar-bottom">
        <div className="workspace-note"><span className="workspace-light" /> Demo workspace</div>
        <div className="profile"><Avatar name={employee ? "Maya Reed" : "Alex Morgan"} /><div><strong>{employee ? "Maya Reed" : "Alex Morgan"}</strong><small>{employee ? "Simulated employee" : "Simulated IT agent"}</small></div></div>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="breadcrumb"><PanelTop size={16} /><span>IT Operations</span><ChevronRight size={13} /><strong>{label}</strong></div>
        <button className="button secondary" onClick={() => {
          setEmployee(!employee)
          setEditor(null)
          setQuery('')
          location.hash = employee ? 'overview' : 'service-desk'
        }}>{employee ? 'Switch to demo IT agent' : 'Switch to demo employee'}</button>
      </header>
      <main id="main-content" tabIndex={-1} className="content">
        {error && <div role="alert" className="storage-error">{error}</div>}
        {page === 'overview' && <Suspense fallback={<p role="status">Loading dashboard…</p>}>
          <PageHeading title="Overview" description="Monitor service desk activity, hardware availability, and employee onboarding.">
            <button className="button primary" onClick={newTicket}><Plus size={18} /> New ticket</button>
          </PageHeading>
          <Overview data={data} />
        </Suspense>}
        {page === 'service-desk' && (detailId
          ? <TicketDetail key={detailId} ticket={selectedTicket} showAsset={!employee || Boolean(assets.find(asset => asset.id === selectedTicket?.assetId))} asset={assets.find(asset => asset.id === selectedTicket?.assetId)}
              back={ticketList} edit={employee ? undefined : ticket => setEditor({ ticket })} addNote={employee ? undefined : (ticket, note, visibility) => saveTicket(ticket, note, new Date().toISOString(), visibility)} />
          : <ServiceDesk employee={employee} route={route} tickets={tickets} newTicket={newTicket} query={query} setQuery={setQuery} />)}
        {page === 'assets' && (detailId
          ? <AssetDetail key={detailId} asset={assets.find(asset => asset.id === detailId)}
              tickets={tickets.filter(ticket => ticket.assetId === detailId)} saveAsset={employee ? undefined : saveAsset} />
          : <Assets assets={assets} employee={employee} saveAsset={employee ? undefined : saveAsset} />)}
        {page === 'onboarding' && <Onboardings entries={onboardings} assets={assets} confirmControl={employee ? undefined : (entry, control, operator) => {
          const controls = { ...entry.controls }
          const wasConfirmed = Boolean(controls[control])
          if (wasConfirmed) delete controls[control]
          else controls[control] = { by: operator, at: new Date().toISOString() }
          save({ ...data, onboardings: data.onboardings.map(item => item.id === entry.id ? { ...item, controls } : item) },
            { kind: 'onboarding', label: wasConfirmed ? 'Compliance control reopened' : 'Compliance control confirmed',
              detail: `${entry.employee} · ${control} · ${operator}` })
        }} toggle={employee ? undefined : (entry, index, label) => {
          if (label === 'Prepare laptop' && onboardingProgress(entry, data.assets).laptopBlocked) return
          const tasks = entry.tasks.map((done, taskIndex) => taskIndex === index ? !done : done)
          save({ ...data, onboardings: data.onboardings.map(item => item.id === entry.id ? { ...item, tasks } : item) },
            { kind: 'onboarding', label: tasks[index] ? 'Onboarding task completed' : 'Onboarding task reopened', detail: `${entry.employee} · ${label}` })
        }} />}
        {page === 'knowledge-base' && <KnowledgeBase id={detailId} />}
        {page === 'settings' && <>
          <PageHeading title="Settings" description="Manage the local demo workspace." />
          <section className="panel detail-section">
            <h2>Reset demo data</h2>
            <p className="muted">Restore the fictional tickets, devices, and checklists for this browser.</p>
            <button type="button" className="button secondary reset-button" onClick={() => setResetOpen(true)}>Reset demo data</button>
          </section>
        </>}
        <footer className="footer"><span>PITLANE · Your IT. Back on track.</span><a href="#overview">Workspace overview <ArrowUpRight size={13} /></a></footer>
      </main>
    </div>
    {resetOpen && <Modal title="Reset demo data?" subtitle="Settings" close={() => setResetOpen(false)}>
      <div className="editor">
        <p>All changes in this browser’s demo workspace will be replaced by the original fictional data.</p>
        <div className="modal-actions"><button className="button secondary" onClick={() => setResetOpen(false)}>Cancel</button><button className="button primary" onClick={() => {
          save(createDemo())
          setQuery('')
          setResetOpen(false)
          location.hash = 'overview'
        }}>Reset workspace</button></div>
      </div>
    </Modal>}
    {editor && <TicketEditor ticket={editor.ticket} tickets={data.tickets} assets={data.assets} close={() => setEditor(null)} save={saveTicket} workspace={employee ? { requester: 'Maya Reed', assignees: [] } : undefined} />}
  </div>
}
