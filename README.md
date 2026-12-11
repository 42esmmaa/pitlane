# PITLANE

**Your IT. Back on track.**

PITLANE is an independent IT service management portfolio project for corporate IT teams. The demo connects incident handling, hardware assignments, and employee onboarding in one workspace.

## Run locally

Requires Node.js 20.19+ in the 20.x line or 22.12+ and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite.

```sh
pnpm typecheck
pnpm build
pnpm preview
```

## MVP

- Overview with five calculated metrics, a seven-day ticket chart, recent activity, and a priority queue.
- Service Desk with ticket creation, editing, search, filters, assignment, and status changes. Each ticket has a shareable workspace link, an event timeline, and append-only work notes.
- Hardware inventory with employee assignment, status changes, and links between tickets and device records.
- Onboarding checklists with automatic progress and completion status.
- Knowledge Base and Settings appear as planned pages.

All seeded records are fictional. Use fictional information when adding demo records. Changes persist in LocalStorage for the current browser and origin. Clear the browser's site data for that origin to start the scenario again.

## Project notes

- [Product vision](docs/product-vision.md)
- [Architecture and limitations](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Live demo script](docs/demo-script.md)
- [Contributor instructions](AGENTS.md)

The MVP uses React, Vite, TypeScript in strict mode, Tailwind CSS, Inter, Lucide, Recharts, and pnpm. AI-assisted development tools were used for implementation, documentation, and verification.
