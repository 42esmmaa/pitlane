import type { DemoState, Ticket } from './model'

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000).toISOString()
}

export function createDemo(): DemoState {
  const cases: [string, Ticket['category'], Ticket['priority'], Ticket['status'], string, string, number][] = [
    ['Shared drive unavailable', 'Network', 'Critical', 'In Progress', 'Jordan Ellis', 'Alex Morgan', 1],
    ['Endpoint protection alert', 'Security', 'Critical', 'Open', 'Casey Brooks', 'Samira Vogel', 3],
    ['Cannot access finance workspace', 'Access Management', 'High', 'Open', 'Taylor Quinn', '', 5],
    ['Conference room display flickers', 'Hardware', 'High', 'Waiting for User', 'Riley Park', 'Noah Chen', 12],
    ['Request a design software license', 'Software', 'Medium', 'Open', 'Casey Brooks', '', 22],
    ['Replace docking station', 'Hardware', 'Medium', 'In Progress', 'Jordan Ellis', 'Noah Chen', 28],
    ['Add printer to office network', 'Network', 'Low', 'Open', 'Riley Park', '', 47],
    ['PDF preview fails on desktop', 'Software', 'Low', 'Resolved', 'Taylor Quinn', 'Alex Morgan', 49],
    ['Reset password for training portal', 'Access Management', 'Medium', 'Closed', 'Casey Brooks', 'Samira Vogel', 51],
    ['Meeting room camera offline', 'Hardware', 'High', 'Resolved', 'Jordan Ellis', 'Noah Chen', 76],
    ['Set up shared mailbox', 'General Support', 'Medium', 'Resolved', 'Riley Park', 'Alex Morgan', 88],
    ['Update workstation software', 'Software', 'Low', 'Closed', 'Taylor Quinn', 'Noah Chen', 121],
    ['Restore access to team folder', 'Access Management', 'Medium', 'Resolved', 'Jordan Ellis', 'Samira Vogel', 146],
  ]
  const tickets = cases.map(([title, category, priority, status, requester, assignee, age], index) => {
    const resolved = status === 'Resolved' || status === 'Closed'
    return {
      type: (index === 4 || index === 6 || index === 10 ? 'Service Request' : 'Incident') as Ticket['type'],
      firstResponseAt: resolved || status === 'In Progress' || status === 'Waiting for User' ? hoursAgo(age - 0.25) : undefined,
      id: `IT-${1042 - index}`, title, category, priority, status, requester, assignee,
      description: `${requester} reported: ${title}. Follow up with the requester to confirm the impact and verify the outcome.`,
      createdAt: hoursAgo(age), resolvedAt: resolved ? hoursAgo(age - (index - 4)) : undefined,
      notes: resolved ? 'Service restored. Requester confirmed the outcome.' : '',
    }
  })
  const start = (offset: number) => hoursAgo(-offset * 24)
  return {
    tickets,
    assets: [
      { id: 'AST-021', name: 'Fieldbook 14', type: 'Laptop', employee: '', status: 'Available', location: 'Berlin · IT stockroom' },
      { id: 'AST-022', name: 'Fieldbook 16', type: 'Laptop', employee: 'Jordan Ellis', status: 'Assigned', location: 'Berlin · Floor 2' },
      { id: 'AST-023', name: 'ViewPanel 27', type: 'Monitor', employee: '', status: 'Available', location: 'Berlin · IT stockroom' },
      { id: 'AST-024', name: 'DeskLink USB-C', type: 'Dock', employee: '', status: 'Maintenance', location: 'Berlin · Repair bench' },
      { id: 'AST-025', name: 'Fieldbook 14', type: 'Laptop', employee: 'Riley Park', status: 'Assigned', location: 'Hamburg · Floor 1' },
      { id: 'AST-026', name: 'CallPoint Pro', type: 'Headset', employee: '', status: 'Available', location: 'Hamburg · IT stockroom' },
      { id: 'AST-027', name: 'DeskLink USB-C', type: 'Dock', employee: '', status: 'Available', location: 'Berlin · IT stockroom' },
      { id: 'AST-028', name: 'Fieldbook 14', type: 'Laptop', employee: 'Casey Brooks', status: 'Assigned', location: 'Berlin · Floor 2' },
    ],
    onboardings: [
      { id: 'ONB-001', employee: 'Maya Reed', role: 'Product Designer', team: 'Design', startDate: start(0), tasks: [true, false, false, false, false, false] },
      { id: 'ONB-002', employee: 'Taylor Quinn', role: 'Operations Analyst', team: 'Operations', requiresLaptop: false, startDate: start(-2), tasks: [true, true, true, true, false, false] },
      { id: 'ONB-003', employee: 'Casey Brooks', role: 'Support Specialist', team: 'Customer Success', startDate: start(-7), tasks: Array<boolean>(6).fill(true) },
    ],
    activity: [
      { id: 'demo-1', label: 'Ticket moved to In Progress', detail: 'IT-1042 · Alex Morgan', at: hoursAgo(0.5), kind: 'ticket' },
      { id: 'demo-2', label: 'User account created', detail: 'Maya Reed · Onboarding', at: hoursAgo(2), kind: 'onboarding' },
      { id: 'demo-3', label: 'Laptop returned to stock', detail: 'AST-021 · Fieldbook 14', at: hoursAgo(4), kind: 'asset' },
    ],
  }
}
