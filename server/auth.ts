import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import type { WorkspaceUser } from '../src/shared-contract'

export type Principal = WorkspaceUser & { subject: string }
export type VerifyToken = (token: string) => Promise<Principal | null>

export function tokenVerifier(issuer: string, audience: string, keys?: JWTVerifyGetKey): VerifyToken {
  const getKey = keys ?? createRemoteJWKSet(new URL(issuer + '/protocol/openid-connect/certs'))
  return async token => {
    try {
      const { payload } = await jwtVerify(token, getKey, { issuer, audience, algorithms: ['RS256'], requiredClaims: ['sub', 'exp'] })
      const roles = (payload.realm_access as { roles?: unknown } | undefined)?.roles
      const username = payload.preferred_username
      if (!Array.isArray(roles) || typeof username !== 'string' || !username.trim() || username.length > 80 || !payload.sub) return null
      const role = roles.includes('admin') ? 'admin' : roles.includes('agent') ? 'agent' : roles.includes('employee') ? 'employee' : null
      if (!role) return null
      const fullName = typeof payload.name === 'string' ? payload.name.trim().slice(0, 80) : ''
      return { subject: payload.sub, username, name: fullName || username, role }
    } catch {
      return null
    }
  }
}
