# PITLANE

[![CI](https://github.com/42esmmaa/pitlane/actions/workflows/ci.yml/badge.svg)](https://github.com/42esmmaa/pitlane/actions/workflows/ci.yml)

**Your IT. Back on track.**

**[Live-Demo](https://42esmmaa.github.io/pitlane/)** · runs entirely in the browser with fictional data

![Übersicht mit Ticket-Kennzahlen, Ticketvolumen, letzten Aktivitäten und Prioritäts-Queue](docs/screenshots/de/overview.png)

| Service-Desk-Ticket | IT-Assets |
|---|---|
| ![Ticketdetail mit Verlauf, Ticketdetails und Service-Level-Fristen](docs/screenshots/de/service-desk-ticket.png) | ![Hardwarebestand mit Suche, Filtern und Zuweisungen](docs/screenshots/de/it-assets.png) |
| **Onboarding** | **Mobil** |
| ![Onboarding-Checklisten mit Laptop-Voraussetzung und Compliance-Bereitschaft](docs/screenshots/de/onboarding.png) | <img src="docs/screenshots/de/mobile-overview.png" alt="Übersicht auf einem 390 Pixel breiten Smartphone-Bildschirm" width="260"> |

<details>
<summary>English screenshots</summary>

![Overview dashboard with ticket metrics, ticket volume, recent activity and the priority queue](docs/screenshots/en/overview.png)

| Service Desk ticket | IT Assets |
|---|---|
| ![Ticket detail with history, ticket details and service level deadlines](docs/screenshots/en/service-desk-ticket.png) | ![Hardware inventory with search, filters and assignments](docs/screenshots/en/it-assets.png) |
| **Onboarding** | **Mobile** |
| ![Onboarding checklists with laptop requirement and compliance readiness](docs/screenshots/en/onboarding.png) | <img src="docs/screenshots/en/mobile-overview.png" alt="Overview on a 390 pixel wide phone screen" width="260"> |

</details>

Screenshots are generated in German and English from the demo build with `pnpm screenshots` (fixed clock, Europe/Berlin, 1440×900 and 390×844).

PITLANE is an independent IT service management portfolio project. It connects incident handling, hardware assignments, and new employee setup in a fictional corporate workspace.

## Run the local demo

Use Node.js 24 LTS (Node 22.12+ on the 22.x line also works) and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints. The demo has no account or external service. **Settings → Reset demo data** restores its starting point after confirmation. The [live demo script](docs/demo-script.md) covers the Maya Reed scenario.

- Overview with a compact ticket volume chart, activity, a priority queue, active SLA breaches, and SLA compliance for resolved tickets.
- Service Desk with incidents and requests, queues, deadlines, public replies, internal work notes, and SLA filters.
- IT Assets with search and filters, serials, assignment history, and device lifecycle.
- Onboarding with a required laptop check, dynamic progress, and manually confirmed compliance controls.
- Knowledge Base with six fictional guides, related articles, search, in-form suggestions, and browser-local feedback.
- **Switch to demo employee** shows Maya’s own tickets, hardware and onboarding. The role switch simulates the workflow locally.
- German and English interface. The language follows the browser on the first visit, can be switched in the top bar, and uses German date, time, and number formats in German.

PITLANE is an independent portfolio project. It uses fictional records and company guidance.

## Run the shared ticket workspace

The shared workspace uses Docker Compose for PostgreSQL and Keycloak. The frontend and API run on the host. The Compose services bind to loopback for local development.

1. Copy `.env.example` to `.env`. Choose local values for `POSTGRES_PASSWORD`, `KC_BOOTSTRAP_ADMIN_USERNAME` and `KC_BOOTSTRAP_ADMIN_PASSWORD`. Put the same database password in `DATABASE_URL`, URL-encoded if necessary.
2. Start the supporting services and apply the checked-in migration.

   ```sh
   docker compose up -d --wait postgres keycloak
   pnpm db:migrate
   ```

3. Open the Keycloak admin console at `http://127.0.0.1:8080/admin/` and select realm **pitlane**. Under **Users**, set a local password for each imported account, **maya** (employee) and **noah** (agent). Use permanent passwords for the demo or complete the password change at first login.
4. In separate terminals run `pnpm dev:api` and `pnpm dev:shared`. Open `http://127.0.0.1:5173/`. Use separate browser profiles to sign in as Maya and Noah at the same time.
5. As Maya, submit a ticket. As Noah, select **Refresh tickets**, open the ticket, assign it to **noah**, post a public reply, add an internal note, and resolve it. Maya can refresh to see the status and public reply. Agents can open **Overview** for SLA reporting. Her ticket list is scoped to her account.

For a built shared frontend, run `pnpm build:shared` and `pnpm start:api`, then open `http://127.0.0.1:3000/`. The demo build stays in `dist/`; the shared build goes to `dist-shared/`. The imported OIDC client uses exact loopback redirect URLs. Update its configuration if you change ports or deploy to a new origin.

The shared workspace covers tickets, public replies, private notes, a ticket/SLA dashboard, and Knowledge Base. Inventory, onboarding, manual compliance, role simulation, and demo reset remain in the local demo. The Keycloak `admin` realm role has the same ticket permissions as `agent` at this stage. It grants no workspace-administration screen.

## Verification

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm test:api
pnpm build
pnpm build:shared
pnpm exec playwright install chromium
pnpm test:e2e
pnpm screenshots   # optional: regenerate docs/screenshots/de and docs/screenshots/en
```

CI runs these checks on Ubuntu with Node.js 24 and a frozen pnpm lockfile. Failed browser runs retain diagnostic artifacts. See the [CI pipeline](docs/ci-pipeline.md) for the workflow and local equivalents.

The API integration test applies the Drizzle migration against PGlite and checks signed JWTs, ownership, private notes, resolution history, and conflicting writes. The Playwright tests start a clean demo browser context with a pinned locale and verify the Maya workflow, reset, and the German language switch. An axe-core scan checks the main screens in German and English for WCAG 2.1 A/AA violations. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an installed Chromium-compatible browser.

The API exposes `GET /health` and database-backed `GET /health/readiness`. See [architecture](docs/architecture.md), [business processes and SLA](docs/business-processes.md), [data model](docs/data-model.md), [security, data protection and co-determination](docs/security.md), [product vision](docs/product-vision.md), [roadmap](docs/roadmap.md), [Interviewvorbereitung](docs/interview-preparation.md), and [repository instructions](AGENTS.md). AI-assisted development tools were used for implementation, documentation, and verification.
