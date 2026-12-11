import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Keycloak from 'keycloak-js'
import { LogOut, RefreshCw } from 'lucide-react'
import { Avatar, Empty, PageHeading } from './components/ui'
import { KnowledgeBase } from './features/knowledge-base'
import { ServiceDesk, TicketEditor } from './features/service-desk'
import { TicketDetail } from './features/ticket-detail'
import type { Ticket } from './model'
import { ticketHref } from './routes'
import type { SharedTicket, WorkspaceUser } from './shared-contract'

const Overview = lazy(() => import('./features/overview'))

const auth = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://127.0.0.1:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'pitlane',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT ?? 'pitlane-web',
})
let session: Promise<boolean> | undefined

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    await auth.updateToken(30)
  } catch {
    throw new Error('Your session expired. Reload the page to sign in again.')
  }
  const headers = new Headers(init?.headers)
  headers.set('Authorization', `Bearer ${auth.token}`)
  if (init?.body) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, { ...init, headers })
  if (!response.ok) {
    const problem = await response.json().catch(() => undefined) as { title?: string } | undefined
    throw new Error(problem?.title ?? 'The ticket API is unavailable.')
  }
  return response.json() as Promise<T>
}

export default function SharedWorkspace() {
  const [user, setUser] = useState<WorkspaceUser>()
  const [tickets, setTickets] = useState<SharedTicket[]>([])
  const [route, setRoute] = useState(location.hash)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<{ ticket?: SharedTicket } | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const writing = useRef(false)
  const requestId = useRef(0)
  const search = route.split('?')[1]
  const id = /^#service-desk\/([^/]+)$/.exec(route.split('?')[0])?.[1]
  const knowledge = /^#knowledge-base(?:\/([^/?]+))?$/.exec(route)
  const ticket = tickets.find(item => item.id === id)
  const employee = user?.role === 'employee'

  const refresh = useCallback(async () => {
    const id = ++requestId.current
    setRefreshing(true)
    try {
      const current = await request<SharedTicket[]>('/tickets')
      if (requestId.current === id) { setTickets(current); setError('') }
    } catch (error) {
      if (requestId.current === id) setError(error instanceof Error ? error.message : 'Tickets could not be loaded.')
    } finally {
      if (requestId.current === id) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const updateRoute = () => setRoute(location.hash)
    window.addEventListener('hashchange', updateRoute)
    session ??= auth.init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
    void session.then(async authenticated => {
      if (!active) return
      updateRoute()
      if (!authenticated) {
        setError('Sign in to open the shared workspace.')
        return
      }
      const person = await request<WorkspaceUser>('/me')
      if (!active) return
      setUser(person)
      await refresh()
    }).catch(() => {
      if (active) setError('The shared workspace could not sign in. Check that Keycloak and the API are running and that your account has a workspace role.')
    })
    return () => { active = false; window.removeEventListener('hashchange', updateRoute) }
  }, [refresh])

  async function save(draft: Ticket, note: string, existing?: SharedTicket, visibility: 'internal' | 'public' = 'internal') {
    if (writing.current) throw new Error('Another ticket update is still saving.')
    writing.current = true
    try {
      const { title, description, category, type, priority, status, assignee } = draft
      const fields = { title, description, category, type }
      const saved = existing
        ? await request<SharedTicket>('/tickets/' + existing.id, {
          method: 'PATCH', headers: { 'If-Match': `"${existing.version}"` },
          body: JSON.stringify({ ...fields, priority, status, assignee, note, visibility }),
        })
        : await request<SharedTicket>('/tickets', { method: 'POST', body: JSON.stringify(fields) })
      requestId.current++
      setRefreshing(false)
      setTickets(current => existing ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      setError('')
      setEditor(null)
      if (!existing) location.hash = ticketHref(saved.id, route)
    } finally {
      writing.current = false
    }
  }

  if (!user) return <main className="content">
    <PageHeading title="PITLANE" description="Shared IT workspace" />
    {error ? <div className="panel detail-section">
      <Empty title="Sign-in required">{error}</Empty>
      <button className="button primary" onClick={() => void auth.login().catch(() => setError('Sign-in is unavailable. Check that Keycloak is running and reload.'))}>Sign in</button>
    </div> : <p role="status">Connecting to the workspace…</p>}
  </main>

  return <>
    <header className="topbar">
      <a className="wordmark" href="#service-desk">PIT<span>LANE</span></a>
      <div className="shared-actions">
        <a className="button secondary" href="#knowledge-base">Knowledge Base</a>
        {!employee && <a className="button secondary" href={route === '#overview' ? '#service-desk' : '#overview'}>{route === '#overview' ? 'Service Desk' : 'Overview'}</a>}
        <span className="person"><Avatar name={user.name} />{user.name} · {employee ? 'Employee' : 'IT Operations'}</span>
        <button className="button secondary" onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={15} /> Refresh tickets</button>
        <button className="button secondary" onClick={() => void auth.logout({ redirectUri: location.origin + '/' }).catch(() => setError('Sign-out could not be completed.'))}><LogOut size={15} /> Sign out</button>
      </div>
    </header>
    <main className="content">
      {error && <div role="alert" className="storage-error">{error}</div>}
      {knowledge ? <KnowledgeBase id={knowledge[1]} /> : refreshing && !tickets.length ? <p role="status">Loading tickets…</p> : !employee && route === '#overview'
        ? <Suspense fallback={<p role="status">Loading dashboard…</p>}>
            <PageHeading title="Overview" description="Track shared service desk performance." />
            <Overview shared data={{ tickets, assets: [], activity: [], onboardings: [] }} />
          </Suspense>
        : id ? <TicketDetail key={id} showAsset={false} ticket={ticket} back={'#service-desk' + (search ? '?' + search : '')}
            edit={employee ? undefined : () => { if (ticket) setEditor({ ticket }) }}
            addNote={employee || !ticket ? undefined : (draft, note, visibility) => save(draft, note, ticket, visibility)} />
        : <ServiceDesk route={route} tickets={tickets} newTicket={() => setEditor({})}
            query={query} setQuery={setQuery} operator={user.username} employee={employee} />}
    </main>
    {editor && <TicketEditor ticket={editor.ticket} tickets={tickets} assets={[]} close={() => setEditor(null)}
      save={(draft, note) => save(draft, note, editor.ticket)}
      workspace={{
        requester: user.name,
        assignees: [...new Set([user.username, ...tickets.map(item => item.assignee).filter(Boolean)])],
      }} />}
  </>
}
