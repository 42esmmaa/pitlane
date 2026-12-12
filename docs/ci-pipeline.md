# Continuous integration

The [CI workflow](../.github/workflows/ci.yml) runs for pushes, pull requests, and manual dispatch. The Ubuntu job uses Node.js 24 and the pnpm version pinned in `package.json`. It caches the package store, uses a frozen lockfile, sets a 20-minute job limit, and cancels superseded runs for the same branch or pull request.

The job grants only `contents: read`, checks out without persisted Git credentials, and runs no commands that write to Git or create commits or pushes.

| Check | Command |
|---|---|
| Reproducible installation | `pnpm install --frozen-lockfile` |
| Type checking and ESLint | `pnpm typecheck`, `pnpm lint` |
| Domain rules and PGlite API integration | `pnpm test`, `pnpm test:api` |
| Both production variants | `pnpm build`, `pnpm build:shared` |
| Browser regression and accessibility tests | `pnpm exec playwright install --with-deps chromium`, `pnpm test:e2e` |

`test/accessibility.e2e.ts` runs axe-core through `@axe-core/playwright` against the main demo screens, a detail view of each record type, and the new ticket dialog, in German and English. It checks the WCAG 2.0 and 2.1 A and AA rules and fails on any violation. No rules or elements are excluded. Fixes belong in the UI.

PGlite runs PostgreSQL semantics in process and applies the same Drizzle migration as the shared app. CI does not start the full Keycloak and PostgreSQL stack. The pipeline publishes any available Playwright report, traces, and screenshots after a failure. The README badge reflects actual GitHub runs once the workflow is present on GitHub.

## Live demo deployment

The separate [Pages workflow](../.github/workflows/pages.yml) runs on pushes to `main` and on manual dispatch. It builds only the local demo with `pnpm build` and sets `PITLANE_BASE_PATH=/<repository>/`, so Vite emits asset URLs below the GitHub Pages project path. Without that variable, the development server, preview, Playwright, and the shared build keep the root path `/`. The build job has `contents: read`. Only the deploy job receives `pages: write` and `id-token: write` for `actions/deploy-pages`. The repository setting **Pages → Source** must be **GitHub Actions**.
