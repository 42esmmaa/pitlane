# Architecture

PITLANE has a local React demo and a shared ticket workspace. Vite serves and builds it. Strict TypeScript defines shared model types, Tailwind provides theme tokens and base utilities, Inter is hosted with the app, Lucide provides icons, and Recharts renders the ticket volume chart. pnpm installs the locked dependencies. Shared controls use native HTML elements and project CSS. The accent color is the project's own signal red `#c8371d` with derived tints in `src/styles.css`. White text on the primary button reaches 5.2:1 (WCAG AA). PITLANE uses no third-party brand colors, names, or logos.

## Boundaries

| Location | Responsibility |
| --- | --- |
| `src/model.ts` | Domain types and canonical status values |
| `src/demo.ts` | Fictional seed records in German or English with dates relative to initialization |
| `src/business-rules.ts`, `src/sla.ts` | Device lifecycle, onboarding progress, and shared SLA calculation |
| `src/ticket-history.ts` | Ticket events and compatibility with earlier snapshots |
| `src/routes.ts` | Ticket and asset detail links |
| `src/store.ts` | LocalStorage reads and writes plus a bounded activity log |
| `src/App.tsx` | App shell, URL hash navigation, and feature mutations |
| `src/features/` | Overview, ticket management, assets, and onboarding |
| `src/components/` | Shared labels, avatars, modal, heading, and empty states |
| `src/i18n/` | German and English dictionaries, locale detection, Intl formatting, and display translation of stored system phrases |
| `src/styles.css` | Theme, responsive layout, and component styles |

Hash navigation keeps static hosting simple and makes ticket filter links shareable. The Overview module loads separately to keep chart code out of the initial bundle on other pages. Browser-native dialogs, selects, and checkboxes provide focus handling and keyboard interaction.

## Language and formats

The interface is available in German and English. The first visit follows `navigator.language`: English browser languages get English, all others German. A selection in the top bar is saved under `pitlane.locale` and sets `<html lang>`. The English dictionary defines the message type. The German dictionary is typed against it, so a missing translation fails `pnpm typecheck`. Dates, times, and numbers use `Intl` with `de-DE` or `en-US`. German uses the 24-hour clock.

Stored records keep canonical English values: status, priority and category enums, ticket events, activity entries, and asset history. The UI translates known system phrases when it renders them. Notes, replies, titles, and names are shown as written. The same applies to tickets from the shared API, so neither the database nor the API changes. Demo seed content is created in the active language at first load and on reset. A later language switch does not rewrite saved tickets.

The demo stores a single versioned snapshot under `pitlane.demo.v1`. Ticket, asset, checklist, and activity changes are written together. Storage failures surface in the workspace. An invalid saved snapshot falls back to fresh demo data.

## Metric definitions

- Open Tickets includes Open, In Progress, and Waiting for User.
- Critical Incidents counts active Incident tickets with Critical priority.
- Active SLA Breaches (Aktive SLA-Verletzungen) counts active tickets whose combined SLA state is Breached, meaning a response or resolution deadline has passed. It uses `activeSlaBreaches` from `src/sla.ts`, the same `ticketSla` state the Service Desk list shows. The tile links to `#service-desk?status=active&sla=Breached`, which shows exactly these tickets.
- SLA Compliance (resolved) (SLA-Erfüllung (gelöst)) is the share of the current Resolved or Closed tickets that met both response and resolution deadlines. Active tickets are not included. A dashboard can therefore show 100 % compliance and active breaches together, which is why both tiles appear next to each other. See the [policy](business-processes.md).
- Average Resolution Time uses elapsed time from creation to resolution on Resolved or Closed tickets. Reopening clears the resolution timestamp.
- Available IT Assets counts inventory records with Available status.
- Pending Onboardings counts checklists with unfinished tasks or an unmet laptop requirement.
- Ticket Volume shows creations and tickets with a resolution event each day, counted once per ticket per day. Reopening retains earlier resolution events. The chart uses seven calendar days in the browser's timezone.

## Local demo limits

Data is scoped to the current browser origin. Concurrent tabs can overwrite each other's changes. Activity is limited to 50 entries and serves as a demo timeline. Ticket work notes are append-only in the UI. Legacy notes and recorded resolutions remain visible and are incorporated into the timeline on the next ticket edit. Imported notes use the recorded resolution or creation time as a fallback. Editing a ticket can link it to one device. The device view derives its linked tickets from that relationship. The local demo needs no authentication or server storage. Settings can restore its operational seed data. An onboarding card derives laptop links and eligibility from current assignments. Losing the required laptop reopens preparation. Manually confirmed controls have their own readiness count. Knowledge Base feedback stays in the browser in both modes.

## Shared ticket workspace

The shared frontend runs under Vite’s `shared` mode. It calls a same-origin Hono API through the development proxy or the Node server. PostgreSQL stores a ticket aggregate including its event history, indexed by the requester’s Keycloak subject. Drizzle migrations version the schema. Ticket references use database-generated IDs.

Keycloak signs access tokens after authorization-code login with PKCE. The API independently checks the issuer, audience, signature, expiration, and workspace role. Employees can create requests and read only their own tickets. Agents and admins can read and edit all tickets. Employee responses omit internal work notes and show public replies. The agent ticket dashboard uses the same SLA calculation as the local demo. A version precondition guards each edit. The ticket update and its new history entries are written in one conditional SQL statement.

Keycloak can federate an existing corporate directory instead of keeping its own accounts. With Microsoft Entra ID, an app registration in the tenant becomes an OpenID Connect identity provider in the `pitlane` realm (discovery URL `https://login.microsoftonline.com/<tenant-id>/v2.0/.well-known/openid-configuration`). Identity provider mappers turn Entra group or app-role claims into the realm roles `employee`, `agent`, and `admin`. The API stays unchanged. It still validates only tokens that Keycloak signed, with its issuer, audience, and roles, and ownership continues to use the Keycloak subject. This federation is a documented integration path. The repository neither configures nor tests it.

Inspired by the `veranstaltung` project, the API provides separate liveness and readiness endpoints, REST problem responses, Compose-managed local dependencies, and a checked-in database migration. Asset management and onboarding still run in the standalone demo. The shared workspace uses manual refresh to show changes from other browser sessions. Agent assignment currently offers the signed-in operator and usernames already assigned on tickets.
