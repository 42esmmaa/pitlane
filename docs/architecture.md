# Architecture

PITLANE has a local React demo and a shared ticket workspace. Vite serves and builds it. Strict TypeScript defines shared model types, Tailwind provides theme tokens and base utilities, Inter is hosted with the app, Lucide provides icons, and Recharts renders the ticket volume chart. pnpm installs the locked dependencies. Shared controls use native HTML elements and project CSS.

## Boundaries

| Location | Responsibility |
| --- | --- |
| `src/model.ts` | Domain types, status values, and common formatting |
| `src/demo.ts` | Fictional seed records with dates relative to initialization |
| `src/business-rules.ts`, `src/sla.ts` | Device lifecycle, onboarding progress, and shared SLA calculation |
| `src/ticket-history.ts` | Ticket events and compatibility with earlier snapshots |
| `src/routes.ts` | Ticket and asset detail links |
| `src/store.ts` | LocalStorage reads and writes plus a bounded activity log |
| `src/App.tsx` | App shell, URL hash navigation, and feature mutations |
| `src/features/` | Overview, ticket management, assets, and onboarding |
| `src/components/` | Shared labels, avatars, modal, heading, and empty states |
| `src/styles.css` | Theme, responsive layout, and component styles |

Hash navigation keeps static hosting simple and makes ticket filter links shareable. The Overview module loads separately to keep chart code out of the initial bundle on other pages. Browser-native dialogs, selects, and checkboxes provide focus handling and keyboard interaction.

The demo stores a single versioned snapshot under `pitlane.demo.v1`. Ticket, asset, checklist, and activity changes are written together. Storage failures surface in the workspace. An invalid saved snapshot falls back to fresh demo data.

## Metric definitions

- Open Tickets includes Open, In Progress, and Waiting for User.
- Critical Incidents counts active Incident tickets with Critical priority.
- Average Resolution Time uses elapsed time from creation to resolution on Resolved or Closed tickets. Reopening clears the resolution timestamp.
- Available IT Assets counts inventory records with Available status.
- Pending Onboardings counts checklists with unfinished tasks or an unmet laptop requirement.
- Ticket Volume shows creations and tickets with a resolution event each day, counted once per ticket per day. Reopening retains earlier resolution events. The chart uses seven calendar days in the browser's timezone.

- SLA Compliance is based on the current resolved or closed population and requires both deadlines to be met. See the [policy](business-processes.md).

## Local demo limits

Data is scoped to the current browser origin. Concurrent tabs can overwrite each other's changes. Activity is limited to 50 entries and serves as a demo timeline. Ticket work notes are append-only in the UI. Legacy notes and recorded resolutions remain visible and are incorporated into the timeline on the next ticket edit. Imported notes use the recorded resolution or creation time as a fallback. Editing a ticket can link it to one device. The device view derives its linked tickets from that relationship. The local demo needs no authentication or server storage. Settings can restore its operational seed data. An onboarding card derives laptop links and eligibility from current assignments. Losing the required laptop reopens preparation. Manually confirmed controls have their own readiness count. Knowledge Base feedback stays in the browser in both modes.

## Shared ticket workspace

The shared frontend runs under Vite’s `shared` mode. It calls a same-origin Hono API through the development proxy or the Node server. PostgreSQL stores a ticket aggregate including its event history, indexed by the requester’s Keycloak subject. Drizzle migrations version the schema. Ticket references use database-generated IDs.

Keycloak signs access tokens after authorization-code login with PKCE. The API independently checks the issuer, audience, signature, expiration, and workspace role. Employees can create requests and read only their own tickets. Agents and admins can read and edit all tickets. Employee responses omit internal work notes and show public replies. The agent ticket dashboard uses the same SLA calculation as the local demo. A version precondition guards each edit. The ticket update and its new history entries are written in one conditional SQL statement.

Inspired by the `veranstaltung` project, the API provides separate liveness and readiness endpoints, REST problem responses, Compose-managed local dependencies, and a checked-in database migration. Asset management and onboarding still run in the standalone demo. The shared workspace uses manual refresh to show changes from other browser sessions. Agent assignment currently offers the signed-in operator and usernames already assigned on tickets.
