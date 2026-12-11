# Verification record

Last run: 2026-12-11, Node 26.14, pnpm 9.15.4, PostgreSQL 17, Redis 7.4, Mailpit (Docker), Chrome headless.

## Static checks

| Check | Command | Result |
| --- | --- | --- |
| Install | `pnpm install` | pass; `pnpm-lock.yaml` present and used by the prior Docker build |
| Prisma client | `pnpm db:generate` | pass |
| Type check | `pnpm typecheck` (after building `packages/*`) | pass: database, shared, validation, api, worker, web |
| Lint | `pnpm lint` | pass, 0 problems |
| Unit tests | `pnpm test` | 11/11 pass (includes geography) |
| Build | `pnpm build` | pass (vendor chunks split; main chunk ~600 kB) |

## Database

- `pnpm db:deploy` applied `202612110001_initial` to a fresh database.
- `prisma migrate diff --from-migrations … --to-schema-datamodel …` against a shadow database: **No difference detected**.
- `pnpm db:seed` creates only the platform domain and settings.

## Functional suites (live API + worker + PostgreSQL + Redis + Mailpit)

| Suite | Result | Covers |
| --- | --- | --- |
| `pnpm test:integration` | pass | registration and SMTP verification, workspace isolation, 8 concurrent requests on a one-time link (exactly one 302), destination validation, alias conflicts, CSRF, idempotent conversions, analytics, approval policy |
| `pnpm test:e2e` | 157/157 pass | roles and invitations, folders/tags, link lifecycle, CSV import/export, redirects (302/404/410, UTM, password challenge, preview, click caps), rules and simulation, experiments, QR, campaigns, analytics CSV/JSON/PDF, shared reports, approvals, domains (honest DNS failure), real health checks and webhook delivery by the worker, SSRF rejections, API keys and scopes, audit, abuse reports, 2FA and recovery codes, password reset, sessions, platform admin moderation/suspension, ownership transfer |
| `pnpm test:scheduled` | pass | resend verification, IP allow/block lists, scheduled report email with CSV and PDF attachments sent by the worker sweep, schedule advancement, logout everywhere |

## Browser walk-through

Every public page and every `/app/*` page was opened as a newly registered user at 1440×900 and 390×844, in light
and dark themes, with no page errors and no failing API calls after verification. Through the real UI: registration,
email verification, login, link creation, link detail (short URL, copy, share), rule builder and simulation,
dashboard with generated traffic, command palette, QR creation with live preview, campaign, API key (secret shown
once), folder, tag, team invitation, webhook and saved report dialogs, abuse form. No page overflows horizontally at
390px.

## Docker

`docker compose up -d --build` built the API/worker and web images from the lockfile, ran the one-shot migration,
started the API (healthy), worker and nginx frontend. The integration, e2e (157/157) and scheduled suites and the
browser tour all pass against the containerized stack.

## Bugs found at runtime and fixed

- Outbound HTTP (health checks, webhooks, reputation provider) failed for every request: the pinned-DNS `lookup`
  did not support Node's `{ all: true }` form. Every health check had been recorded as BROKEN.
- Restoring a quarantined link always set it to DRAFT; it now returns to its previous status.
- Drafts and rejected links could not be archived.
- Link destinations and webhook URLs accepted loopback/private/metadata IP literals.
- The auth rate limit (10 per 10 minutes per IP) counted logout and 2FA management; it now covers credential
  endpoints only, and 2FA endpoints have their own limit.
- The management API limit was per IP only, so a team behind one NAT shared 120 requests/minute; it is now per
  session with a looser per-IP ceiling.
- Analytics breakdowns showed raw database IDs for rules, variants, campaigns and QR codes, and "Unknown" for
  "no rule matched"; names and clear labels are now shown, and campaign/QR/all UTM breakdowns are on the dashboard.
- The link detail page never showed the short URL; it now has copy, share and QR actions.
- CSV import errors were raw JSON; imported links were always drafts.
- Mobile: screen-reader-only spans escaped the table scroll container and widened the page; the header crowded the
  breadcrumb; there was no search entry point.
- Plus the original compile blockers: two syntax errors, ~20 type errors, pino import style, Tailwind config,
  root `pnpm deploy` script collision, ESM root package.

## Final verification pass

The [24-entry closure map](REMAINING_VERIFICATION.md) ties every formerly `[~]` checklist item to executed checks. Results from the existing Docker stack:

| Suite | Result |
| --- | --- |
| `pnpm test` | 11/11 pass |
| `ALLOW_INTEGRATION_TESTS=1 pnpm test:remaining` | 60/60 assertions pass |
| `ALLOW_INTEGRATION_TESTS=1 pnpm test:browser` | 14/14 Chrome checks pass |
| `ALLOW_INTEGRATION_TESTS=1 pnpm test:security` | 14/14 checks pass |
| `ALLOW_INTEGRATION_TESTS=1 pnpm test:regression` | original integration pass; E2E 157/157; scheduled pass |
| `pnpm typecheck`, `pnpm lint`, `pnpm build` | pass; Vite reports a nonfatal large chunk advisory |

The local [DB-IP Lite country dataset](GEOGRAPHY.md) resolves IPv4 and IPv6 from disk. Tests confirm US selection from the real public `8.8.8.8` range, country allow/block rules, unknown private addresses, named rule/country analytics, and refusal of forged geographic and forwarding headers. The data is an estimate, requires monthly refresh and attribution, and cannot infer regions. The dataset itself is excluded from Git.

Final security review exercised cross-workspace reads and mutations for links, rules, experiments, QR codes, campaigns, folders, tags, health history, reports, API keys and webhooks. It also covered foreign associations, scoped analytics and API-key workspace pinning. One defect was fixed: updating a foreign tag previously returned success without changing it; the endpoint now returns 404. Five invalid environment settings fail startup, expired sessions/keys are rejected, and a log marker placed in a query, cookie, auth header and CSRF header did not appear in structured logs. The local Compose API now trusts zero proxy hops, and nginx refreshes its API address after container replacement. Production ingress configuration remains operator controlled.

The browser suite used the running web app for profile and QR file uploads, drag-and-drop ordering after reload, conflict warnings, grid/bulk actions, UTM-to-link and campaign assignment, campaign comparison/report export, API-key form values, webhook history/retry and experiment CSV export. The worker suites exercised actual scheduler transitions, notifications, retention boundaries and repeated cleanup, a real destination failure/recovery, and clean worker restart with queued work.

No database or Docker volume was deleted. Production SMTP deliverability, custom-domain DNS/TLS provisioning, external reputation integrations and sustained high-load behavior require the external deployment described in [PRODUCTION.md](PRODUCTION.md). No scalable redirect service or benchmark was added.

## Basic public-hosting preparation

The hosting overlay (`docker-compose.hosting.yml`) was validated with test DNS/SMTP values. It resolves separate HTTPS app and redirect hosts, maps the API to production cookie/proxy settings, passes external SMTP settings to the worker, and exposes Caddy on ports 80/443. The 147-word `DEPLOYMENT.md` and `ENV_SETUP.md` cover deployment and every environment variable. Existing `.env` keys and database volumes were retained. The normal build, typecheck, lint and 11 unit tests pass after these changes. The updated local Docker application passes the original integration/E2E/scheduled regression suites; this is a local regression, not a claim that a public host or third-party SMTP has been exercised. DNS, certificate issuance, Brevo credentials/delivery and remote VM availability require the operator's accounts and domain.

Production configuration check (local, no external services): importing the compiled API with an HTTP app origin fails; a valid HTTPS app/short-host pair parses. Importing the compiled worker with local Mailpit settings fails in production mode; with test external SMTP settings it starts and its transport requires STARTTLS on port 2525. No email was sent in this check. Public DNS, TLS certificates and provider delivery remain unverified.
