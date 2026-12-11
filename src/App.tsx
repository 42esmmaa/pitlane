import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Boxes, ChevronRight, LayoutGrid, PanelTop, Plus, Settings, Ticket as TicketIcon, UserRoundPlus } from 'lucide-react'
import { Avatar, Empty, Modal, PageHeading } from './components/ui'
import { type Asset, type Ticket } from './model'
import { createDemo } from './demo'
import { useDemo } from './store'
import { ServiceDesk, TicketEditor } from './features/service-desk'
import { AssetDetail, Assets } from './features/assets'
import { Onboardings } from './features/onboarding'
import { TicketDetail } from './features/ticket-detail'
import { ticketHref } from './routes'
import { recordTicketUpdate } from './ticket-history'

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
  const page = currentPage(route)
  const detailId = route.split('?')[0].split('/')[1]
  const search = route.split('?')[1]
  const ticketList = '#service-desk' + (search ? '?' + search : '')
  const selectedTicket = data.tickets.find(ticket => ticket.id === detailId)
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

  function saveTicket(ticket: Ticket, note: string, at: string) {
    const previous = data.tickets.find(item => item.id === ticket.id)
    const updated = recordTicketUpdate(ticket, previous, at, note)
    save({
      ...data,
      tickets: previous ? data.tickets.map(item => item.id === ticket.id ? updated : item) : [updated, ...data.tickets],
    }, {
      kind: 'ticket',
      label: !previous ? 'Ticket created' : previous.status !== ticket.status ? `Ticket moved to ${ticket.status}` : 'Ticket updated',
      detail: `${ticket.id} · ${ticket.title}`,
    })
    setEditor(null)
    if (!previous) location.hash = ticketHref(ticket.id, page === 'service-desk' ? route : '')
  }

  function saveAsset(asset: Asset) {
    save({ ...data, assets: data.assets.map(item => item.id === asset.id ? asset : item) }, {
      kind: 'asset',
      label: asset.employee ? 'Asset assigned' : 'Asset updated',
      detail: `${asset.id} · ${asset.employee || asset.status}`,
    })
  }

  return <div className="shell">
    <a className="skip-link" href="#main-content" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#overview" aria-label="PITLANE home">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="wordmark">PIT<span>LANE</span></span>
      </a>
      <div className="nav-section">Workspace</div>
      <nav aria-label="Workspace">{pages.map(({ id, label, icon: Icon }) =>
        <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
          <Icon size={18} /><span>{label}</span>{page === id && <ChevronRight className="nav-chevron" size={14} />}
        </a>
      )}</nav>
      <div className="sidebar-bottom">
        <div className="workspace-note"><span className="workspace-light" /> Demo workspace</div>
        <div className="profile"><Avatar name="Alex Morgan" /><div><strong>Alex Morgan</strong><small>IT Operations</small></div></div>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="breadcrumb"><PanelTop size={16} /><span>IT Operations</span><ChevronRight size={13} /><strong>{label}</strong></div>
        <span className="topbar-tag"><span /> Fictitious data</span>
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
          ? <TicketDetail key={detailId} ticket={selectedTicket} asset={data.assets.find(asset => asset.id === selectedTicket?.assetId)}
              back={ticketList} edit={ticket => setEditor({ ticket })} addNote={(ticket, note) => saveTicket(ticket, note, new Date().toISOString())} />
          : <ServiceDesk route={route} tickets={data.tickets} newTicket={newTicket} query={query} setQuery={setQuery} />)}
        {page === 'assets' && (detailId
          ? <AssetDetail key={detailId} asset={data.assets.find(asset => asset.id === detailId)}
              tickets={data.tickets.filter(ticket => ticket.assetId === detailId)} saveAsset={saveAsset} />
          : <Assets assets={data.assets} />)}
        {page === 'onboarding' && <Onboardings entries={data.onboardings} assets={data.assets} toggle={(entry, index, label) => {
          const tasks = entry.tasks.map((done, taskIndex) => taskIndex === index ? !done : done)
          save({ ...data, onboardings: data.onboardings.map(item => item.id === entry.id ? { ...item, tasks } : item) },
            { kind: 'onboarding', label: tasks[index] ? 'Onboarding task completed' : 'Onboarding task reopened', detail: `${entry.employee} · ${label}` })
        }} />}
        {page === 'knowledge-base' && <>
          <PageHeading title="Knowledge Base" description="Planned for a future release." />
          <div className="panel"><Empty title="Unavailable in this demo">The knowledge base will provide internal IT guides and troubleshooting articles.</Empty></div>
        </>}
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
    {editor && <TicketEditor ticket={editor.ticket} tickets={data.tickets} assets={data.assets} close={() => setEditor(null)} save={saveTicket} />}
  </div>
}
