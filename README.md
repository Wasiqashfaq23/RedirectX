# RedirectX

RedirectX is a link management application built with React, Express, PostgreSQL, Redis, and a background worker.

The signed-in workspace has six pages.

| Page | What you can do |
| --- | --- |
| Overview | Review link, click, and active campaign totals. |
| Links | Enter a title and destination, generate a short URL, and copy it. |
| QR Codes | Choose a link, generate its QR code, and download a PNG. |
| Campaigns | Name a campaign, add existing links, and open campaign analytics. |
| Analytics | Review clicks, estimated visitors, and QR visits by date range. |
| Settings | Update your profile, reset your password, or change appearance. |

The API and database retain existing records and redirect behavior, including links created with advanced options.

## Repository

- `apps/web`: React, TypeScript, React Router, TanStack Query, Zustand, React Hook Form/Zod, Tailwind/shadcn-style Radix components, Recharts, and QR rendering.
- `apps/api`: authentication, account/workspace management, links, routing rules, experiments, analytics, campaigns, QR configurations, domains, monitoring, security, approvals, keys, webhooks, notifications, reports, audit, administration, and visitor redirects.
- `apps/worker`: durable outbox processing, SMTP, click aggregation, notifications, health checks, webhooks, scheduled reports, lifecycle scheduling, and retention.
- `packages/database`: normalized Prisma schema, initial SQL migration, development-only seed.
- `packages/shared`: lifecycle/rule/traffic/UTM/CSV contracts and bounded outbound networking.
- `packages/validation`: reusable input schemas.
- `docs`: security, API, redirect contract, verification, and remaining work.

The repository itself is the `scalelink/` root shown in the specification; no extra nested project folder is required.

## Configuration

Copy `.env.example` to `.env`, then set a PostgreSQL password (in both `POSTGRES_PASSWORD` and `DATABASE_URL`) and
**two different** random 32-byte hex secrets for `ENCRYPTION_KEY` and `VISITOR_HASH_KEY`:

```sh
pw=$(openssl rand -hex 16)
sed -e "s/CHANGE_ME_GENERATE_RANDOM/$pw/g" \
    -e "s/^ENCRYPTION_KEY=$/ENCRYPTION_KEY=$(openssl rand -hex 32)/" \
    -e "s/^VISITOR_HASH_KEY=$/VISITOR_HASH_KEY=$(openssl rand -hex 32)/" .env.example > .env
```

Do not commit `.env`. SMTP defaults target Mailpit. The application does not fabricate geographic or external malware scan results. `REPUTATION_MODE=local` means the configured prohibited-domain rules only. External mode requires a public HTTPS provider accepting POST `{ "url": "..." }` and returning `{ "safe": true|false }` with a Bearer API credential; failures fail closed during destination changes.

`APP_ORIGIN` is the browser origin. `SHORT_BASE_URL` must use `PLATFORM_DOMAIN` with no path. Local defaults are `http://localhost:5173` and `http://localhost:4000`. Browser API calls use a same-origin `/api` proxy so session and CSRF cookies work together. Trust only the exact configured proxy hop count; trusted geographic headers must be stripped and replaced by your ingress.

## Local development

Requirements: Node.js 22+, pnpm 9, Docker (your user must be able to reach the Docker socket).

```sh
pnpm install
pnpm db:generate
docker compose up -d postgres redis mailpit   # infrastructure only
pnpm db:deploy                                # apply migrations
pnpm db:seed                                  # optional; development only
pnpm -r --filter './packages/*' build         # shared packages (needed for typecheck/build)
SMTP_HOST=localhost pnpm dev                  # web :5173, API + redirects :4000, worker
```

Open http://localhost:5173, register, and open the verification email in Mailpit at http://localhost:8025. New users
get a personal workspace automatically. The worker must be running for email, click aggregation, health checks,
webhooks and scheduled reports. API docs: http://localhost:4000/docs.

The seed creates only the platform domain and platform settings; it refuses to run in production and never creates
accounts, links or analytics.

## Docker development

```sh
docker compose up --build
```

The one-shot migration service completes before API and worker startup. PostgreSQL and Redis use persistent named volumes and health checks; Redis uses AOF and noeviction for queue reliability. API and worker stop gracefully. Service ports bind to loopback by default. Images install from the committed `pnpm-lock.yaml` with `--frozen-lockfile`.

This Compose file intentionally runs the API in development mode for HTTP localhost cookies. For public deployment, use the production override and a properly configured TLS ingress:

```sh
docker compose -f docker-compose.yml -f docker-compose.production.yml up --build -d
```

Set HTTPS origins and route the app hostname to web, the short-link platform/custom hostnames to API. Configure certificates at ingress. DNS verification does **not** provision routing or certificates. Keep Redis/PostgreSQL/Mailpit inaccessible from the public Internet, configure backups and restore testing, and review `docs/SECURITY.md` before exposure.

## Secure initial administrator

Set ADMIN_EMAIL for an existing account and run:

```sh
pnpm admin:provision
```

Existing users are promoted without overwriting their password or verification status. To provision a new administrator for API tests, supply a unique ADMIN_PASSWORD of at least 12 characters in the environment and remove it after provisioning. There is no hardcoded administrator login.

## Verification

Run build, analysis, and unit checks from the repository root.

```sh
pnpm -r --filter './packages/*' build
pnpm typecheck
pnpm lint
pnpm test
```

### Chrome workspace tests

Start a disposable local stack with the web app on port 5173, the API on port 4000, and Mailpit on port 8025. The test worker must send to Mailpit because the browser fixtures register and verify temporary accounts. Keep production SMTP credentials out of the test stack.

```sh
pnpm run pnpm:test
# Visible Chrome walkthrough:
pnpm run pnpm:manual
```

The automated suite runs the six-page workflow plus Analytics and invalid-link regression cases. The manual checklist is `tests/manual-six-page.md`. Chrome defaults to `/opt/google/chrome/google-chrome`; set `CHROME_PATH` if it is installed elsewhere. For an isolated loopback stack on other ports, set `TEST_APP_ORIGIN`, `TEST_API_URL`, and `TEST_MAILPIT_URL`. Screenshots are saved in `test-results/playwright/simple/`. To check all six pages at five viewport sizes, run `ALLOW_INTEGRATION_TESTS=1 pnpm exec tsx scripts/sqe/compat.ts`. Results go to `test-results/compat/`.

### Chrome locator recovery with Healenium

Start a [Healenium](https://github.com/healenium/healenium) proxy backed by Selenium or ChromeDriver. Chrome must be able to reach the app URL from its own network. If Chrome runs inside a container, its loopback address belongs to that container. Set `HEALENIUM_PROXY_URL` to the proxy endpoint and `CHROME_BIN` to Chrome on the driver host when needed.

```sh
ALLOW_INTEGRATION_TESTS=1 HEALENIUM_PROXY_URL=http://127.0.0.1:18085 pnpm test:healing
```

The test records a working profile input locator, changes the input ID to simulate a UI update, and uses Healenium to recover the lookup. It checks that the recovered field saves the profile and records the result in `test-results/selenium/simple-healing.json`.

### API and worker regression suites

Run these against the disposable local stack. The suites create temporary accounts. The scheduled-job suite also uses `docker compose exec postgres` to make a report due immediately.

```sh
ALLOW_INTEGRATION_TESTS=1 pnpm test:integration
ALLOW_INTEGRATION_TESTS=1 pnpm test:e2e
ALLOW_INTEGRATION_TESTS=1 pnpm test:remaining
ALLOW_INTEGRATION_TESTS=1 pnpm test:security
ALLOW_INTEGRATION_TESTS=1 pnpm test:scheduled
```

For privileged end-to-end cases, provision a test administrator and set `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` for the runner. Between runs, reset test-stack rate-limit counters if account creation or sign-in starts receiving HTTP 429.

## Important behavior

- Link codes are unique per domain. HTTP/HTTPS destinations only; aliases cannot shadow reserved application routes.
- Approval-required links remain unavailable until approved. Destination/routing/experiment edits invalidate approval. Restoring a quarantined link returns it to its pre-quarantine status (moderator review counts as approval).
- Activation/expiration, workspace restrictions, and click claims are enforced at request time. Row locks protect one-time/capped links; monotonic configuration versions detect concurrent edits. HEAD requests do not consume or record clicks.
- The redirect service is deliberately ordinary and isolated. No distributed redirect architecture, load-testing infrastructure, payments, mobile application, or future SQE experiments are included.
- Click records are durable before queue handoff. Aggregation is idempotent. Daily HMAC identifiers and geography are explicitly estimates; raw IP addresses are not retained in click data.
- QR traffic is attributable only through a valid per-QR query identifier. Password and preview flows preserve that identifier. Archived/deleted QR identifiers stop attribution, but downloaded images still resolve the underlying link.
- Enable conversion attribution on a link to append `sl_click` to its destination URL. The destination backend can submit that ID through the authenticated conversion API. Goal event keys are idempotent within the workspace. No conversion success is invented from click data.
- QR codes inherit their managed link's campaign. Campaign links can be assigned in bulk; individual link editing can remove/move an assignment. Reports use persisted data and revocable hashed share tokens.
- Webhook consumers must verify HMAC signatures/timestamps and deduplicate event IDs. External delivery and SMTP are at least once; an acknowledgement crash can cause a retry.
- Health and webhook requests validate DNS and every redirect hop, pin public IPs, bound time/body sizes, and reject private/metadata networks. This phase has no unrestricted server-side destination preview fetch.

## SQE deliverables (2026-12-17)

The Software Quality Engineering evidence set in `docs/` describes the application before the workspace was simplified. Start with `docs/COVER.md`. The current browser commands are in [Verification](#verification).

- **Requirements & planning:** `00-repository-audit.md`, `01-introduction-and-scope.md`, `02-system-requirements.md` (66 FR + 15 NFR), `03-iso-25010-quality-model.md`, `04-test-strategy.md`, `05-test-plan.md`, `06-risk-analysis.md`, `07-test-design.md`.
- **Test cases & execution:** `08-test-cases.csv` (220 executable cases, 220 PASS), `09-traceability-matrix.md`, `10-manual-test-execution.md` (21/21), `11-automated-test-execution.md`, `12-performance-testing.md`, `13-security-testing.md`, `14-accessibility-testing.md`, `15-compatibility-testing.md`.
- **Defects & reports:** `16-defect-report.md` + `defects.csv` (8 defects: 6 fixed, DEF-004 performance and DEF-008 mobile header clipping open), `17-fixes-and-regression.md`, `18-metrics-and-measurements.md`, `19-screenshots-and-evidence.md`, `20-conclusion.md`, `21-future-recommendations.md`, `22-sqe-process-report.md`.
- **Evidence:** 24 screenshots in `docs/evidence/screenshots/`, logs and JSON results in `test-results/{automated,cases,manual,perf,a11y,compat,security-extra,probes}/`; Playwright proof (20 UI screenshots) in `test-results/playwright/`; Selenium + Healenium proof (20 UI screenshots, healing proof, proxy/DB excerpts) in `test-results/selenium/`.
- **API case harness:** `scripts/sqe/run.ts`, `scripts/sqe/lib.ts`, and `scripts/sqe/cases/`.

```sh
pnpm test:cases
```

The SQE case suite assumes temporarily raised PlatformSettings rate limits (auth 200 / api 10000 / creation 10000) and flushed Redis `limit:*` keys; restore defaults (auth 10 / api 120 / creation 60) afterwards.

## External setup

SMTP configuration is required outside Mailpit. Geographic data requires a trusted ingress integration. External reputation checks require configured credentials or remain honestly local-rule-only. Custom domain routing and TLS require deployment configuration. Privacy and terms pages are clearly labeled templates requiring operator details and legal review.

See [FEATURES.md](FEATURES.md) for verified items and [docs/VERIFICATION.md](docs/VERIFICATION.md) for test results.

Local geography data and attribution: [docs/GEOGRAPHY.md](docs/GEOGRAPHY.md). Production operator requirements: [docs/PRODUCTION.md](docs/PRODUCTION.md). Verification closure: [docs/REMAINING_VERIFICATION.md](docs/REMAINING_VERIFICATION.md).

For semester-project public hosting, use [DEPLOYMENT.md](DEPLOYMENT.md) and [ENV_SETUP.md](ENV_SETUP.md).
