# Continuous integration

The [CI workflow](../.github/workflows/ci.yml) runs for pushes, pull requests, and manual dispatch. The Ubuntu job uses Node.js 24 and the pnpm version pinned in `package.json`. It caches the package store, uses a frozen lockfile, sets a 20-minute job limit, and cancels superseded runs for the same branch or pull request.

The job grants only `contents: read`, checks out without persisted Git credentials, and runs no commands that write to Git or create commits or pushes.

| Check | Command |
|---|---|
| Reproducible installation | `pnpm install --frozen-lockfile` |
| Type checking and ESLint | `pnpm typecheck`, `pnpm lint` |
| Domain rules and PGlite API integration | `pnpm test`, `pnpm test:api` |
| Both production variants | `pnpm build`, `pnpm build:shared` |
| Browser regression tests | `pnpm exec playwright install --with-deps chromium`, `pnpm test:e2e` |

PGlite runs PostgreSQL semantics in process and applies the same Drizzle migration as the shared app. CI does not start the full Keycloak and PostgreSQL stack. The pipeline publishes any available Playwright report, traces, and screenshots after a failure. The README badge reflects actual GitHub runs once the workflow is present on GitHub.
