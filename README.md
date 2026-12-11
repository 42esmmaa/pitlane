# PITLANE

**Your IT. Back on track.**

PITLANE is an independent IT service management portfolio project. It connects incident handling, hardware assignments, and new employee setup in a fictional corporate workspace.

## Run the local demo

Use Node.js 24 LTS (Node 22.12+ on the 22.x line also works) and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints. The demo has no account or external service. **Settings → Reset demo data** restores its starting point after confirmation. The [live demo script](docs/demo-script.md) covers the Maya Reed scenario.

- Overview with calculated metrics, a seven-day ticket chart, activity, and a priority queue.
- Service Desk with search, filters, **My queue**, **Unassigned**, and **Waiting for user**, plus a ticket timeline and work notes.
- Hardware inventory with employee assignment and links between tickets and device records.
- Onboarding checklists with automatic progress and links to assigned laptops.
- Knowledge Base is planned.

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
5. As Maya, submit a ticket. As Noah, select **Refresh tickets**, open the ticket, assign it to **noah**, add an internal note and resolve it. Maya can refresh to see the status and public timeline events. Her ticket list is scoped to her account.

For a built shared frontend, run `pnpm build:shared` and `pnpm start:api`, then open `http://127.0.0.1:3000/`. The demo build stays in `dist/`; the shared build goes to `dist-shared/`. The imported OIDC client uses exact loopback redirect URLs. Update its configuration if you change ports or deploy to a new origin.

The shared workspace covers tickets and history. Inventory, onboarding, dashboard, and demo reset remain in the local demo. The Keycloak `admin` realm role has the same ticket permissions as `agent` at this stage. It grants no workspace-administration screen.

## Verification

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm build:shared
pnpm exec playwright install chromium
pnpm test:e2e
```

The API integration test applies the Drizzle migration against PGlite and checks signed JWTs, ownership, private notes, resolution history, and conflicting writes. The Playwright test starts a clean demo browser context and verifies the Maya workflow and reset. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an installed Chromium-compatible browser.

The API exposes `GET /health` and database-backed `GET /health/readiness`. See [architecture](docs/architecture.md), [product vision](docs/product-vision.md), [roadmap](docs/roadmap.md), and [repository instructions](AGENTS.md). AI-assisted development tools were used for implementation, documentation, and verification.
