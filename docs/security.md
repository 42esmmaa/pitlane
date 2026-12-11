# Security

## Shared workspace

The browser signs in to Keycloak through authorization code flow with PKCE. The API validates access tokens independently using Keycloak’s JWKS, RS256, configured issuer and audience, required expiration and subject, and an allowed realm role. Browser tokens are managed in memory by the Keycloak adapter. Passing a display name as a requester does not establish ownership. Ticket ownership comes from the signed subject.

| Operation | Employee | Agent or admin |
|---|---|---|
| Create a request | Yes, for own subject | Yes, for own subject |
| List and read tickets | Own tickets only | All tickets |
| Change status, assignment, or priority | No | Yes, with current version |
| Read public responses | On own tickets | Yes |
| Read or add internal IT notes | No | Yes |

The API scopes employee reads in SQL and returns 404 when another employee’s ticket is requested. It filters response events through an allowlist, omits private notes, and rejects employee PATCH requests server-side. The database update checks the ticket version to avoid overwriting a concurrent edit. Signed-token tests cover ownership using accounts with the same display name, private notes, wrong audience, expiration, and invalid roles.

## Development boundaries

Keycloak’s imported realm and Compose bindings are for loopback development. Set independent credentials in the ignored `.env` and set demo account passwords locally. Before deployment, configure HTTPS, secrets outside Git, durable identity storage, operational audit retention, backups, and access reviews. This portfolio environment exposes no production security guarantee. Local demo role switching is a simulation with no isolation from a person who controls the browser. The compliance view records manual attestations.
