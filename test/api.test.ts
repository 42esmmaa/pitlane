import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { createApi } from '../server/app'
import { tokenVerifier } from '../server/auth'
import type { SharedTicket } from '../src/shared-contract'

test('ticket persistence, ownership, work notes, and optimistic concurrency', async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256')
  const issuer = 'http://127.0.0.1:8080/realms/pitlane'
  const audience = 'pitlane-api'
  const verifier = tokenVerifier(issuer, audience, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }))
  async function token(username: string, role: string, aud = audience, expiration: string | number = '5m', name = username) {
    return new SignJWT({ preferred_username: username, name, realm_access: { roles: [role] } })
      .setProtectedHeader({ alg: 'RS256' }).setIssuer(issuer).setAudience(aud).setSubject(username)
      .setExpirationTime(expiration).sign(privateKey)
  }
  const maya = await token('maya', 'employee', audience, '5m', 'Maya Reed')
  const other = await token('other', 'employee', audience, '5m', 'Maya Reed')
  const noah = await token('noah', 'agent')
  const admin = await token('admin', 'admin')
  const wrongAudience = await token('maya', 'employee', 'another-api')
  const wrongIssuer = await new SignJWT({ preferred_username: 'maya', realm_access: { roles: ['employee'] } })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer('https://other.invalid').setAudience(audience)
    .setSubject('maya').setExpirationTime('5m').sign(privateKey)
  const { privateKey: unknownKey } = await generateKeyPair('RS256')
  const badSignature = await new SignJWT({ preferred_username: 'maya', realm_access: { roles: ['employee'] } })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer(issuer).setAudience(audience)
    .setSubject('maya').setExpirationTime('5m').sign(unknownKey)
  const wrongRole = await token('maya', 'viewer')
  const expired = await token('maya', 'employee', audience, Math.floor(Date.now() / 1000) - 60)

  const engine = new PGlite()
  try {
    const db = drizzle(engine)
    await migrate(db, { migrationsFolder: './drizzle' })
    const api = createApi(db, verifier)
    function request(path: string, access?: string, method = 'GET', body?: object, version?: number) {
      const headers = new Headers()
      if (access) headers.set('Authorization', 'Bearer ' + access)
      if (version) headers.set('If-Match', `"${version}"`)
      if (body) headers.set('Content-Type', 'application/json')
      return api.request(path, { method, headers, body: body && JSON.stringify(body) })
    }

    assert.equal((await request('/health')).status, 200)
    assert.equal((await request('/health/readiness')).status, 200)
    for (const invalid of [undefined, wrongAudience, wrongIssuer, badSignature, wrongRole, expired]) {
      assert.equal((await request('/api/tickets', invalid)).status, 401)
    }

    const creation = { title: 'VPN fails', description: 'Connection denied', category: 'Network', type: 'Service Request' }
    assert.equal((await request('/api/tickets', maya, 'POST', { ...creation, requester: 'Someone else' })).status, 400)
    const created = await request('/api/tickets', maya, 'POST', creation)
    assert.equal(created.status, 201)
    const ticket: SharedTicket = await created.json()
    assert.equal(ticket.type, 'Service Request')
    assert.equal(ticket.requester, 'Maya Reed')
    assert.equal(ticket.id, 'IT-1001')
    assert.equal(created.headers.get('etag'), '"1"')
    const path = '/api/tickets/' + ticket.id
    assert.deepEqual(await (await request('/api/tickets', other)).json(), [])
    assert.equal((await request(path, other)).status, 404)
    assert.equal((await request(path, admin)).status, 200)

    const update = { ...creation, assignee: 'noah', priority: 'High', status: 'Resolved', note: '' }
    assert.equal((await request(path, maya, 'PATCH', update, 1)).status, 403)
    assert.equal((await request(path, noah, 'PATCH', update)).status, 428)
    assert.equal((await request(path, noah, 'PATCH', update, 1)).status, 400)
    const competing = await Promise.all([
      request(path, noah, 'PATCH', { ...update, note: 'Internal diagnostic confirmed.' }, 1),
      request(path, noah, 'PATCH', { ...update, note: 'Alternative internal diagnostic.' }, 1),
    ])
    assert.deepEqual(competing.map(response => response.status).sort(), [200, 412])

    const ownerView: SharedTicket = await (await request(path, maya)).json()
    assert.equal(ownerView.status, 'Resolved')
    assert.equal(ownerView.version, 2)
    assert.equal(ownerView.history?.some(event => event.kind === 'note'), false)
    const operatorView: SharedTicket = await (await request(path, noah)).json()
    assert.equal(operatorView.history?.filter(event => event.kind === 'note').length, 1)

    const reopened = await request(path, noah, 'PATCH', { ...update, status: 'Open' }, 2)
    assert.equal(reopened.status, 200)
    const reloaded: SharedTicket = await (await createApi(db, verifier).request(path, {
      headers: { Authorization: `Bearer ${noah}` },
    })).json()
    assert.equal(reloaded.status, 'Open')
    assert.equal(reloaded.resolvedAt, undefined)
    assert.ok(reloaded.history?.some(event => event.kind === 'resolution'))
    const response = await request(path, noah, 'PATCH', {
      ...update, status: 'In Progress', note: 'We are investigating.', visibility: 'public',
    }, 3)
    assert.equal(response.status, 200)
    const employeeReloaded: SharedTicket = await (await request(path, maya)).json()
    assert.ok(employeeReloaded.firstResponseAt)
    assert.equal(employeeReloaded.history?.find(event => event.kind === 'reply')?.detail, 'We are investigating.')
    assert.equal(employeeReloaded.history?.some(event => event.kind === 'note'), false)
    assert.equal((await request('/api/tickets/IT-2147483648', noah)).status, 404)
  } finally {
    await engine.close()
  }
})
