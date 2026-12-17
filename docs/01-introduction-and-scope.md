# 01 — Introduction and Scope

## 1. Purpose

This document set records the software quality engineering (SQE) activities performed on **ScaleLink**, a self-hosted URL shortener and link-management platform. The goal is to verify the system against its intended requirements, evaluate its quality characteristics using ISO/IEC 25010 as a reference model, and provide reproducible evidence for every PASS/FAIL/BLOCKED status reported.

The work was executed against a running local deployment of the repository at commit `4cc0ebe`, not against a specification document or an idealized system.

## 2. System overview

ScaleLink is a pnpm/TypeScript monorepo:

| Component | Technology | Default port | Responsibility |
| --- | --- | --- | --- |
| `apps/api` | Express 4.21, Prisma, Redis, BullMQ producers | 4000 | REST API under `/api/v1`, redirect runtime, OpenAPI, Swagger UI |
| `apps/web` | React 19, Vite, TanStack Query | 5173 | SPA dashboard (`/app/*`) |
| `apps/worker` | Node, BullMQ consumers, tsx | — (process) | Email/notification outbox, click ingestion, health checks, retention, scheduled reports, webhook delivery |
| `packages/database` | Prisma + PostgreSQL 17 | 5432 (container) | Schema, migrations, seed |
| `packages/validation` | Zod schemas | — | Shared request validation |
| `packages/shared`, `packages/config` | TS libraries | — | Shared types, config loading |
| PostgreSQL | `postgres:17-alpine` container | 55432 (host→container) | Primary datastore |
| Redis | `redis:7.4-alpine` container | 63790 | Sessions-independent caching, rate limits, BullMQ queues |
| Mailpit | `axllent/mailpit` container | 1025 SMTP / 8025 UI | Email capture in local mode |

Docker Compose also defines a production-style stack (`docker-compose.production.yml`, Caddy) that was **not** executed for this report; the local developer topology (native Node processes + Docker infra containers) was used throughout.

## 3. In scope

- Authentication, registration, email verification, password reset, TOTP two-factor authentication, sessions, account management and data export.
- Workspaces, membership roles (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`), invitations, workspace settings, custom domains and DNS verification.
- Links: create/read/update/delete, aliases, scheduling, expiry, click caps, one-time links, password gates, preview/interstitial, fallback URL, geo/IP allow/block lists, UTM, folder/tag/favorite organisation, revisions, bulk operations, import/export, approval (submit/moderate) and quarantine flows.
- Redirect runtime: slug resolution, access gates, targeting rules, 301/302/404/410 behaviour, visitor cookie, unlock flow.
- QR codes: generation, styling (including logo), export (SVG/PNG/PDF), bulk generation, duplication.
- Analytics: click ingestion, conversions, dashboards, reports, CSV export, shared reports with tokens, scheduled report delivery, retention purging of click events and health history.
- Experiments (A/B/n variants), campaign and goal management, webhooks (HMAC signing, retries, rotation, test events), API keys (expiry, quota, rotation, usage), link health monitoring with notification on broken/recovered destinations.
- Admin back office: users, workspaces, domains, links, moderation, abuse reports, security events, audit logs, platform settings, job inspection/retry.
- Platform behaviour: rate limiting (auth/API/creation/2FA), CSRF/origin guard, security headers, error envelope, request IDs, health endpoint, OpenAPI contract.
- Manual exploratory testing of the web UI, automated browser walkthroughs, exploratory sessions and defect logging.

## 4. Out of scope and exclusions

| Exclusion | Rationale |
| --- | --- |
| A separate horizontally scalable redirect API / edge service / global DNS infrastructure | Not present in this repository; the in-app redirect route IS tested. External DNS/TLS and production CDN behaviour require infrastructure outside the local environment. |
| Real SMTP provider deliverability (SPF/DKIM/DMARC, inbox placement) | Environment uses Mailpit capture; only message composition/routing is verified. |
| Real external reputation providers (Google Web Risk, etc.) | `REPUTATION_MODE=local`; provider URLs are configured but inert. Domain-blocking logic is verified through the local blocklist. |
| Payment/billing | No billing module exists in the codebase. |
| Production hardening of Docker/Caddy topology, backups, HA, load balancing | Operational scope beyond application SQE; documented in `DEPLOYMENT.md`. |
| Mobile native applications | None exist. |
| Penetration testing of third-party dependencies | Out of scope; dependency audit observed statically only. |

## 5. Test environment

- Host: Arch Linux, user `wasiq`, Node v26.14.0, pnpm 9.15.4, Google Chrome `/opt/google/chrome/chrome`.
- Application processes: `pnpm dev` (API + web + worker via tsx watch) run as a transient systemd user unit; API log capture in `.artifacts/dev.log`.
- Infrastructure: Docker Compose services `postgres`, `redis`, `mailpit`, all healthy; database seeded and admin provisioned (`admin@example.test`).
- Domains: `app.localhost` (dashboard), `go.localhost` (short links), both resolved via `/etc/hosts`; API base `http://localhost:4000/api/v1`.
- Configuration: `.env` validated against the API Zod schema; local-mode defaults (SMTP to Mailpit on `127.0.0.1:1025`, reputation, geo database).
- Rate limits: platform defaults `auth=10/min`, `api=120/min`, `creation=60/min`; raised temporarily for bulk automated suites and restored afterwards (documented in 17).

## 6. References

- Repository audit: `docs/00-repository-audit.md`.
- API contract: `docs/api/openapi.json` and Swagger UI at `http://localhost:4000/docs`.
- Existing verification notes: `docs/VERIFICATION.md`, `docs/REMAINING_VERIFICATION.md`, `FEATURES.md`, `IMPLEMENTATION_PLAN.md`.
- Test evidence: `test-results/automated/`, `test-results/manual/`, `docs/evidence/screenshots/`.

## 7. Glossary

| Term | Meaning |
| --- | --- |
| SQE | Software Quality Engineering |
| SUT | System under test (ScaleLink) |
| Alias/slug/code | The path segment identifying a short link (3–64 chars `[A-Za-z0-9_-]`) |
| Gate | A condition that alters a redirect (password, one-time, click cap, schedule, geo/IP, fallback, preview) |
| Health check | Scheduled or manual probe of a link destination |
| Outbox | Durable `OutboxMessage` row relayed to BullMQ for email/notification delivery |
| DEF-nnn | Defect identifier used in 16-defect-report |
| TC-nnn | Test case identifier used in 08-test-cases |
