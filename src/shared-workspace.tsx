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
import { LanguageSelect, useI18n } from './i18n'
import type { Messages } from './i18n/en'

const Overview = lazy(() => import('./features/overview'))

const auth = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://127.0.0.1:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'pitlane',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT ?? 'pitlane-web',
})
let session: Promise<boolean> | undefined

async function request<T>(t: Messages, path: string, init?: RequestInit): Promise<T> {
  try {
    await auth.updateToken(30)
  } catch {
    throw new Error(t.shared.sessionExpired)
  }
  const headers = new Headers(init?.headers)
  headers.set('Authorization', `Bearer ${auth.token}`)
  if (init?.body) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, { ...init, headers })
  if (!response.ok) {
    const problem = await response.json().catch(() => undefined) as { title?: string } | undefined
    throw new Error(problem?.title ?? t.shared.apiUnavailable)
  }
  return response.json() as Promise<T>
}

export default function SharedWorkspace() {
  const { t } = useI18n()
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
      const current = await request<SharedTicket[]>(t, '/tickets')
      if (requestId.current === id) { setTickets(current); setError('') }
    } catch (error) {
      if (requestId.current === id) setError(error instanceof Error ? error.message : t.shared.loadFailed)
    } finally {
      if (requestId.current === id) setRefreshing(false)
    }
  }, [t])

  useEffect(() => {
    let active = true
    const updateRoute = () => setRoute(location.hash)
    window.addEventListener('hashchange', updateRoute)
    session ??= auth.init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
    void session.then(async authenticated => {
      if (!active) return
      updateRoute()
      if (!authenticated) {
        setError(t.shared.signInPrompt)
        return
      }
      const person = await request<WorkspaceUser>(t, '/me')
      if (!active) return
      setUser(person)
      await refresh()
    }).catch(() => {
      if (active) setError(t.shared.signInFailed)
    })
    return () => { active = false; window.removeEventListener('hashchange', updateRoute) }
  }, [refresh])

  async function save(draft: Ticket, note: string, existing?: SharedTicket, visibility: 'internal' | 'public' = 'internal') {
    if (writing.current) throw new Error(t.shared.busy)
    writing.current = true
    try {
      const { title, description, category, type, priority, status, assignee } = draft
      const fields = { title, description, category, type }
      const saved = existing
        ? await request<SharedTicket>(t, '/tickets/' + existing.id, {
          method: 'PATCH', headers: { 'If-Match': `"${existing.version}"` },
          body: JSON.stringify({ ...fields, priority, status, assignee, note, visibility }),
        })
        : await request<SharedTicket>(t, '/tickets', { method: 'POST', body: JSON.stringify(fields) })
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
    <div className="topbar-actions shared-language"><LanguageSelect /></div>
    <PageHeading title="PITLANE" description={t.shared.subtitle} />
    {error ? <div className="panel detail-section">
      <Empty title={t.shared.signInRequired}>{error}</Empty>
      <button className="button primary" onClick={() => void auth.login().catch(() => setError(t.shared.signInUnavailable))}>{t.shared.signIn}</button>
    </div> : <p role="status">{t.shared.connecting}</p>}
  </main>

  return <>
    <header className="topbar">
      <a className="wordmark" href="#service-desk">PIT<span>LANE</span></a>
      <div className="shared-actions">
        <LanguageSelect />
        <a className="button secondary" href="#knowledge-base">{t.shell.pages['knowledge-base']}</a>
        {!employee && <a className="button secondary" href={route === '#overview' ? '#service-desk' : '#overview'}>{route === '#overview' ? t.shell.pages['service-desk'] : t.shell.pages.overview}</a>}
        <span className="person"><Avatar name={user.name} />{user.name} · {employee ? t.shared.employee : t.shared.itOperations}</span>
        <button className="button secondary" onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={15} /> {t.shared.refresh}</button>
        <button className="button secondary" onClick={() => void auth.logout({ redirectUri: location.origin + '/' }).catch(() => setError(t.shared.signOutFailed))}><LogOut size={15} /> {t.shared.signOut}</button>
      </div>
    </header>
    <main className="content">
      {error && <div role="alert" className="storage-error">{error}</div>}
      {knowledge ? <KnowledgeBase id={knowledge[1]} /> : refreshing && !tickets.length ? <p role="status">{t.shared.loadingTickets}</p> : !employee && route === '#overview'
        ? <Suspense fallback={<p role="status">{t.common.loadingDashboard}</p>}>
            <PageHeading title={t.shell.pages.overview} description={t.overview.sharedDescription} />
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
