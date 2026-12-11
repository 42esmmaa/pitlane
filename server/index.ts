import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApi } from './app'
import { tokenVerifier } from './auth'
import { connectDatabase } from './database'

const issuer = process.env.KEYCLOAK_ISSUER
const audience = process.env.KEYCLOAK_AUDIENCE
if (!issuer || !audience) throw new Error('KEYCLOAK_ISSUER and KEYCLOAK_AUDIENCE are required.')
const url = new URL(issuer)
if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
  throw new Error('Use an HTTPS issuer or a loopback development issuer.')
}
const port = Number(process.env.API_PORT ?? 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid TCP port.')
const { db, close } = connectDatabase()
const app = createApi(db, tokenVerifier(issuer, audience))
app.get('/', serveStatic({ path: './dist-shared/index.html' }))
app.get('/assets/*', serveStatic({ root: './dist-shared' }))
const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port }, address => {
  console.log(`PITLANE API listening on http://127.0.0.1:${address.port}`)
})
function stop() {
  server.close(() => void close())
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
