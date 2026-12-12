import type { DemoState, Ticket } from './model'
import type { Locale } from './i18n/locale'

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000).toISOString()
}

/** Fictional seed content. Names, IDs and product names stay the same in every language. */
const seedEn = {
  titles: [
    'Shared drive unavailable', 'Endpoint protection alert', 'Cannot access finance workspace', 'Conference room display flickers',
    'Request a design software license', 'Replace docking station', 'Add printer to office network', 'PDF preview fails on desktop',
    'Reset password for training portal', 'Meeting room camera offline', 'Set up shared mailbox', 'Update workstation software',
    'Restore access to team folder',
  ],
  description: (requester: string, title: string) => `${requester} reported: ${title}. Follow up with the requester to confirm the impact and verify the outcome.`,
  resolvedNote: 'Service restored. Requester confirmed the outcome.',
  stockroom: 'IT stockroom', floor: (level: number) => `Floor ${level}`, repairBench: 'Repair bench',
  onboardings: [['Product Designer', 'Design'], ['Operations Analyst', 'Operations'], ['Support Specialist', 'Customer Success']],
}
type SeedText = typeof seedEn

const seedDe: SeedText = {
  titles: [
    'Netzlaufwerk nicht erreichbar', 'Warnung des Endpoint-Schutzes', 'Kein Zugriff auf den Finanzbereich', 'Display im Konferenzraum flackert',
    'Lizenz für Designsoftware anfordern', 'Dockingstation austauschen', 'Drucker zum Büronetz hinzufügen', 'PDF-Vorschau schlägt am Desktop fehl',
    'Passwort für das Schulungsportal zurücksetzen', 'Kamera im Besprechungsraum offline', 'Gemeinsames Postfach einrichten', 'Software am Arbeitsplatz aktualisieren',
    'Zugriff auf Teamordner wiederherstellen',
  ],
  description: (requester: string, title: string) => `${requester} meldet: ${title}. Mit der anfragenden Person die Auswirkung klären und das Ergebnis prüfen.`,
  resolvedNote: 'Service wiederhergestellt. Die anfragende Person hat das Ergebnis bestätigt.',
  stockroom: 'IT-Lager', floor: (level: number) => `${level}. OG`, repairBench: 'Reparaturplatz',
  onboardings: [['Product Design', 'Design'], ['Operations-Analyse', 'Operations'], ['Support', 'Customer Success']],
}

const seedText: Record<Locale, SeedText> = { en: seedEn, de: seedDe }

export function createDemo(locale: Locale = 'en'): DemoState {
  const text = seedText[locale]
  const cases: [Ticket['category'], Ticket['priority'], Ticket['status'], string, string, number][] = [
    ['Network', 'Critical', 'In Progress', 'Jordan Ellis', 'Alex Morgan', 1],
    ['Security', 'Critical', 'Open', 'Casey Brooks', 'Samira Vogel', 3],
    ['Access Management', 'High', 'Open', 'Taylor Quinn', '', 5],
    ['Hardware', 'High', 'Waiting for User', 'Riley Park', 'Noah Chen', 12],
    ['Software', 'Medium', 'Open', 'Casey Brooks', '', 22],
    ['Hardware', 'Medium', 'In Progress', 'Jordan Ellis', 'Noah Chen', 28],
    ['Network', 'Low', 'Open', 'Riley Park', '', 47],
    ['Software', 'Low', 'Resolved', 'Taylor Quinn', 'Alex Morgan', 49],
    ['Access Management', 'Medium', 'Closed', 'Casey Brooks', 'Samira Vogel', 51],
    ['Hardware', 'High', 'Resolved', 'Jordan Ellis', 'Noah Chen', 76],
    ['General Support', 'Medium', 'Resolved', 'Riley Park', 'Alex Morgan', 88],
    ['Software', 'Low', 'Closed', 'Taylor Quinn', 'Noah Chen', 121],
    ['Access Management', 'Medium', 'Resolved', 'Jordan Ellis', 'Samira Vogel', 146],
  ]
  const tickets = cases.map(([category, priority, status, requester, assignee, age], index) => {
    const resolved = status === 'Resolved' || status === 'Closed'
    const title = text.titles[index]
    return {
      type: (index === 4 || index === 6 || index === 10 ? 'Service Request' : 'Incident') as Ticket['type'],
      firstResponseAt: resolved || status === 'In Progress' || status === 'Waiting for User' ? hoursAgo(age - 0.25) : undefined,
      id: `IT-${1042 - index}`, title, category, priority, status, requester, assignee,
      description: text.description(requester, title),
      createdAt: hoursAgo(age), resolvedAt: resolved ? hoursAgo(age - (index - 4)) : undefined,
      notes: resolved ? text.resolvedNote : '',
    }
  })
  const start = (offset: number) => hoursAgo(-offset * 24)
  const place = (city: string, area: string) => `${city} · ${area}`
  const [designer, analyst, specialist] = text.onboardings
  return {
    tickets,
    assets: [
      { id: 'AST-021', name: 'Fieldbook 14', type: 'Laptop', employee: '', status: 'Available', location: place('Berlin', text.stockroom) },
      { id: 'AST-022', name: 'Fieldbook 16', type: 'Laptop', employee: 'Jordan Ellis', status: 'Assigned', location: place('Berlin', text.floor(2)) },
      { id: 'AST-023', name: 'ViewPanel 27', type: 'Monitor', employee: '', status: 'Available', location: place('Berlin', text.stockroom) },
      { id: 'AST-024', name: 'DeskLink USB-C', type: 'Dock', employee: '', status: 'Maintenance', location: place('Berlin', text.repairBench) },
      { id: 'AST-025', name: 'Fieldbook 14', type: 'Laptop', employee: 'Riley Park', status: 'Assigned', location: place('Hamburg', text.floor(1)) },
      { id: 'AST-026', name: 'CallPoint Pro', type: 'Headset', employee: '', status: 'Available', location: place('Hamburg', text.stockroom) },
      { id: 'AST-027', name: 'DeskLink USB-C', type: 'Dock', employee: '', status: 'Available', location: place('Berlin', text.stockroom) },
      { id: 'AST-028', name: 'Fieldbook 14', type: 'Laptop', employee: 'Casey Brooks', status: 'Assigned', location: place('Berlin', text.floor(2)) },
    ],
    onboardings: [
      { id: 'ONB-001', employee: 'Maya Reed', role: designer[0], team: designer[1], startDate: start(0), tasks: [true, false, false, false, false, false] },
      { id: 'ONB-002', employee: 'Taylor Quinn', role: analyst[0], team: analyst[1], requiresLaptop: false, startDate: start(-2), tasks: [true, true, true, true, false, false] },
      { id: 'ONB-003', employee: 'Casey Brooks', role: specialist[0], team: specialist[1], startDate: start(-7), tasks: Array<boolean>(6).fill(true) },
    ],
    // Activity labels are canonical system phrases. The UI translates them when it renders the feed.
    activity: [
      { id: 'demo-1', label: 'Ticket moved to In Progress', detail: 'IT-1042 · Alex Morgan', at: hoursAgo(0.5), kind: 'ticket' },
      { id: 'demo-2', label: 'User account created', detail: 'Maya Reed · Onboarding', at: hoursAgo(2), kind: 'onboarding' },
      { id: 'demo-3', label: 'Laptop returned to stock', detail: 'AST-021 · Fieldbook 14', at: hoursAgo(4), kind: 'asset' },
    ],
  }
}
