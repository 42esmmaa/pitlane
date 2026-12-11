import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assetChangeError, onboardingProgress } from '../src/business-rules'
import { createDemo } from '../src/demo'
import { demoSchema } from '../src/demo-schema'
import { articleSuggestions } from '../src/knowledge'
import type { Ticket } from '../src/model'
import { slaCompliance, ticketSla } from '../src/sla'
import { employeeTicket, recordTicketUpdate } from '../src/ticket-history'

const createdAt = '2026-04-03T08:00:00.000Z'
const hour = 3_600_000
const start = Date.parse(createdAt)
const ticket: Ticket = {
  id: 'IT-1001', title: 'VPN fails', description: 'Access denied', requester: 'Maya Reed', assignee: 'Noah Chen',
  category: 'Network', priority: 'Critical', status: 'Open', type: 'Incident', createdAt, notes: '',
}

test('device assignment requires a valid state and an employee', () => {
  const available = createDemo().assets[0]
  const assigned = { ...available, status: 'Assigned' as const, employee: 'Maya Reed' }
  assert.equal(assetChangeError(assigned, available), '')
  assert.ok(assetChangeError({ ...assigned, employee: '' }, available))
  assert.ok(assetChangeError({ ...available, employee: 'Maya Reed' }))
  assert.ok(assetChangeError(assigned, { ...available, status: 'Maintenance' }))
  assert.ok(assetChangeError(assigned, { ...available, status: 'Retired' }))
  assert.ok(assetChangeError(available, { ...available, status: 'Retired' }))
})

test('required laptop gates completion and the seed has one complete onboarding', () => {
  const { assets, onboardings } = createDemo()
  const maya = { ...onboardings[0], tasks: Array<boolean>(6).fill(true) }
  assert.equal(onboardingProgress(maya, assets).completed, 5)
  const laptop = { ...assets[0], status: 'Assigned' as const, employee: maya.employee }
  assert.equal(onboardingProgress(maya, [...assets, laptop]).done, true)
  assert.equal(onboardingProgress(maya, [{ ...laptop, type: 'Monitor' }]).done, false)
  assert.equal(onboardingProgress({ ...maya, requiresLaptop: false }, []).done, true)
  assert.equal(onboardings.filter(entry => onboardingProgress(entry, assets).done).length, 1)
})

test('priority deadlines and SLA thresholds use elapsed time', () => {
  const expected = [[0.5, 4], [2, 8], [8, 24], [24, 72]]
  for (const [index, priority] of (['Critical', 'High', 'Medium', 'Low'] as const).entries()) {
    const sla = ticketSla({ ...ticket, priority }, start)
    assert.equal(sla.response.deadline, start + expected[index][0] * hour)
    assert.equal(sla.resolution.deadline, start + expected[index][1] * hour)
    assert.equal(sla.state, 'On Track')
  }
  assert.equal(ticketSla(ticket, start + 0.4 * hour).state, 'At Risk')
  assert.equal(ticketSla(ticket, start + 0.6 * hour).state, 'Breached')
})

test('reply and resolution timestamps survive ordinary edits and respect reopening', () => {
  const at = (hours: number) => new Date(start + hours * hour).toISOString()
  const internal = recordTicketUpdate(ticket, undefined, createdAt, 'Private details')
  assert.equal(internal.firstResponseAt, undefined)
  const reply = recordTicketUpdate(internal, internal, at(0.5), 'Checking this now.', 'public')
  assert.equal(reply.firstResponseAt, at(0.5))
  assert.equal(employeeTicket(reply).history?.some(event => event.kind === 'note'), false)
  assert.equal(employeeTicket(reply).history?.find(event => event.kind === 'reply')?.detail, 'Checking this now.')
  const resolved = recordTicketUpdate({ ...reply, status: 'Resolved' }, reply, at(4), 'Restored.')
  const closed = recordTicketUpdate({ ...resolved, status: 'Closed' }, resolved, at(5), '')
  assert.equal(closed.resolvedAt, at(4))
  assert.equal(ticketSla(closed, start + 10 * hour).state, 'SLA Met')
  assert.deepEqual(slaCompliance([closed, ticket], start + hour), { met: 1, total: 1, rate: 100 })
  const reopened = recordTicketUpdate({ ...closed, status: 'Open' }, closed, at(6), '')
  assert.equal(reopened.resolvedAt, undefined)
  assert.equal(reopened.firstResponseAt, at(0.5))
  assert.equal(reopened.history?.filter(event => event.kind === 'resolution').length, 1)
  assert.equal(ticketSla(reopened, start + 6 * hour).state, 'Breached')

  const withoutReply = recordTicketUpdate({ ...internal, status: 'Resolved' }, internal, at(1), 'Restored privately.')
  assert.equal(ticketSla(withoutReply, start + 2 * hour).state, 'Breached')
  const followup = recordTicketUpdate(withoutReply, withoutReply, at(2), 'Follow-up.', 'public')
  assert.equal(followup.firstResponseAt, undefined)
})

test('demo snapshots accept compatible older data and reject duplicate devices and malformed records', () => {
  const seed = createDemo()
  assert.equal(demoSchema.safeParse(seed).success, true)
  const legacy = { ...seed, tickets: seed.tickets.map(item => ({ ...item, firstResponseAt: undefined, type: undefined })) }
  assert.equal(demoSchema.safeParse(legacy).success, true)
  assert.equal(demoSchema.safeParse({ ...seed, assets: [...seed.assets, seed.assets[0]] }).success, false)
  assert.equal(demoSchema.safeParse({ ...seed, tickets: [{ ...ticket, createdAt: 'broken' }] }).success, false)
  assert.equal(demoSchema.safeParse({ ...seed, tickets: [{ ...ticket, status: 'Resolved' }] }).success, false)
})

test('VPN submissions suggest the relevant article', () => {
  assert.equal(articleSuggestions('VPN access denied', 'Network')[0]?.id, 'vpn')
})
