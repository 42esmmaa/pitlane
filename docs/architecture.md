# Architecture

PITLANE is a client-side React application. Vite serves and builds it. Strict TypeScript defines shared model types, Tailwind provides theme tokens and base utilities, Inter is hosted with the app, Lucide provides icons, and Recharts renders the ticket volume chart. pnpm installs the locked dependencies. Shared controls use native HTML elements and project CSS.

## Boundaries

| Location | Responsibility |
| --- | --- |
| `src/model.ts` | Domain types, status values, and common formatting |
| `src/demo.ts` | Fictional seed records with dates relative to initialization |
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
- Critical Incidents counts active tickets with Critical priority.
- Average Resolution Time uses elapsed time from creation to resolution on Resolved or Closed tickets. Reopening clears the resolution timestamp.
- Available IT Assets counts inventory records with Available status.
- Pending Onboardings counts checklists with at least one incomplete item.
- Ticket Volume shows creations and tickets with a resolution event each day, counted once per ticket per day. Reopening retains earlier resolution events. The chart uses seven calendar days in the browser's timezone.

## MVP limits and evolution

Data is scoped to the current browser origin. Concurrent tabs can overwrite each other's changes. Activity is limited to 50 entries and serves as a demo timeline. Ticket work notes are append-only in the UI. Legacy notes and recorded resolutions remain visible and are incorporated into the timeline on the next ticket edit. Imported notes use the recorded resolution or creation time as a fallback. Editing a ticket can link it to one device. The device view derives its linked tickets from that relationship. The MVP has no authentication, permissions, server storage, employee portal, real integrations, or SLA automation. Knowledge Base and Settings are placeholders.

A Hono API can replace the LocalStorage adapter, with Drizzle and PostgreSQL handling persistence and transactions. Keycloak can provide identity and role claims. Docker can package the services at that stage. These are roadmap technologies.
