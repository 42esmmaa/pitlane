export const statuses = ['Open', 'In Progress', 'Waiting for User', 'Resolved', 'Closed'] as const
export const ticketTypes = ['Incident', 'Service Request'] as const
export const priorities = ['Low', 'Medium', 'High', 'Critical'] as const
export const categories = ['Hardware', 'Software', 'Network', 'Access Management', 'Security', 'General Support'] as const
export const deviceTypes = ['Laptop', 'Monitor', 'Dock', 'Headset', 'Desktop', 'Other'] as const
export const assetStatuses = ['Available', 'Assigned', 'Maintenance', 'Retired'] as const
export const technicians = ['Alex Morgan', 'Noah Chen', 'Samira Vogel']
export const employees = ['Maya Reed', 'Jordan Ellis', 'Taylor Quinn', 'Riley Park', 'Casey Brooks']
export const complianceControls = [
  'Multi-factor authentication configured', 'Device encryption verified', 'Endpoint protection verified',
  'Security briefing completed', 'Access permissions reviewed', 'Software licenses assigned',
] as const
export const taskNames = ['Create user account', 'Prepare laptop', 'Assign software licenses', 'Configure email access', 'Configure VPN access', 'Complete security briefing']

export type TicketEvent = {
  id: string
  at: string
  label: string
  detail?: string
  kind: 'change' | 'note' | 'reply' | 'resolution'
}

export type Ticket = {
  id: string
  title: string
  description: string
  requester: string
  assignee: string
  status: typeof statuses[number]
  priority: typeof priorities[number]
  category: typeof categories[number]
  createdAt: string
  type?: typeof ticketTypes[number]
  firstResponseAt?: string
  resolvedAt?: string
  notes: string
  history?: TicketEvent[]
  assetId?: string
}

export type Asset = {
  id: string
  name: string
  type: string
  employee: string
  status: typeof assetStatuses[number]
  location: string
  serial?: string
  history?: { at: string; from: string; to: string }[]
}

export type Onboarding = {
  id: string
  employee: string
  role: string
  team: string
  startDate: string
  tasks: boolean[]
  requiresLaptop?: boolean
  controls?: Record<string, { by: string; at: string }>
}

export type Activity = { id: string; label: string; detail: string; at: string; kind: 'ticket' | 'asset' | 'onboarding' }
export type DemoState = { tickets: Ticket[]; assets: Asset[]; onboardings: Onboarding[]; activity: Activity[] }

export const isActive = (ticket: Ticket) => ticket.status !== 'Resolved' && ticket.status !== 'Closed'

export function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', options).format(new Date(date))
}

export const initials = (name: string) => name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase()
