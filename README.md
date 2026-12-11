# ScaleLink 2.0

ScaleLink is a multi-user link management application built as a pnpm monorepo: React/Vite frontend, Express management API, PostgreSQL/Prisma, Redis/BullMQ, SMTP email, and an isolated ordinary redirect handler.

**Status:** builds, type-checks, lints and runs locally. Verified against the running stack by 9 unit tests, the
integration suite, a 157-check end-to-end suite, background-job checks, and a browser walk-through (desktop and
mobile, light and dark). See [FEATURES.md](FEATURES.md) for per-feature evidence and the short list of items that are
implemented but not yet covered by a test, and [docs/VERIFICATION.md](docs/VERIFICATION.md) for results. This is not
a production security certification; review [docs/SECURITY.md](docs/SECURITY.md) before public deployment.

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
sed -e "s/CHANGE_ME/$pw/g" \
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
pnpm dev                                      # web :5173, API + redirects :4000, worker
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

Existing users are promoted without overwriting their password or verification status. To create a new account, supply a unique ADMIN_PASSWORD of at least 12 characters in the environment; remove it immediately after provisioning and enroll TOTP. There is no hardcoded administrator login.

## Verification

```sh
pnpm -r --filter './packages/*' build
pnpm typecheck
pnpm lint
pnpm test        # unit tests
pnpm build       # all packages and apps
```

The functional suites run against a local stack (API, worker, PostgreSQL, Redis, Mailpit). They create and delete
their own temporary accounts and refuse to target anything but localhost:

```sh
ALLOW_INTEGRATION_TESTS=1 pnpm test:integration
ALLOW_INTEGRATION_TESTS=1 pnpm test:scheduled     # uses `docker compose exec postgres` to make a report due now
ADMIN_EMAIL=admin-test@example.test ADMIN_PASSWORD=<12+ chars> pnpm admin:provision
ALLOW_INTEGRATION_TESTS=1 TEST_ADMIN_EMAIL=admin-test@example.test TEST_ADMIN_PASSWORD=<same> pnpm test:e2e
```

The suites register several accounts from one address. With the default platform auth limit (10 credential
requests per 10 minutes per IP), raise it for test runs in Platform admin → Settings, or flush the `limit:*` keys in
Redis between runs.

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

## External setup

SMTP configuration is required outside Mailpit. Geographic data requires a trusted ingress integration. External reputation checks require configured credentials or remain honestly local-rule-only. Custom domain routing and TLS require deployment configuration. Privacy and terms pages are clearly labeled templates requiring operator details and legal review.

See [FEATURES.md](FEATURES.md) for verified items and [docs/VERIFICATION.md](docs/VERIFICATION.md) for test results.

Local geography data and attribution: [docs/GEOGRAPHY.md](docs/GEOGRAPHY.md). Production operator requirements: [docs/PRODUCTION.md](docs/PRODUCTION.md). Verification closure: [docs/REMAINING_VERIFICATION.md](docs/REMAINING_VERIFICATION.md).

For semester-project public hosting, use [DEPLOYMENT.md](DEPLOYMENT.md) and [ENV_SETUP.md](ENV_SETUP.md).
