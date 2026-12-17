# 02 — System Requirements

Requirements are derived from the implemented behaviour (routes, validation schemas, Prisma models, services) and from the product intent documented in `FEATURES.md`/`IMPLEMENTATION_PLAN.md`. Each requirement has a stable ID used by the traceability matrix (09) and the test-case register (08).

## 1. Functional requirements

### 1.1 Accounts, authentication, sessions

| ID | Requirement |
| --- | --- |
| FR-ACC-01 | A visitor can register with name (1–100 chars), valid unique email (≤254 chars, normalised to lower case) and password (12–128 chars). |
| FR-ACC-02 | Registration is rejected with a clear validation error for malformed email, short password, missing name; duplicate active email returns a conflict-style error without leaking account existence unnecessarily. |
| FR-ACC-03 | Registration respects `registrationEnabled`; when disabled, registration is refused. |
| FR-ACC-04 | A verification email is sent (Mailpit locally); the emailed token verifies the account exactly once and unlocks verified-gated actions (link management). |
| FR-ACC-05 | Login requires a correct password for a non-suspended account; invalid credentials return a generic 401; unverified accounts may sign in but verified-gated endpoints return 403 `EMAIL_UNVERIFIED`; credential routes are protected by a configurable auth rate limit. |
| FR-ACC-06 | Sessions are httpOnly cookies; `/auth/me` returns the current user; logout deletes the current session; logout-all deletes every session; sessions can be listed and individually revoked. |
| FR-ACC-07 | Password reset issues a one-time token by email; reset with a valid token changes the password and revokes existing sessions; reused/expired tokens are rejected. |
| FR-ACC-08 | TOTP two-factor authentication can be set up (secret + recovery codes), enabled, used at login via `code`, and disabled with password confirmation; recovery codes are single-use. |
| FR-ACC-09 | Account email change requires password, prevents duplicates, and session preferences can be updated (`PUT /account/preferences`). |
| FR-ACC-10 | A user can export their account data and delete their account (cascading owned data per policy). |
| FR-ACC-11 | Authentication endpoints are exempt from CSRF token requirement but still origin-guarded; state-changing authenticated endpoints require the CSRF token. |

### 1.2 Workspaces, roles, invitations, domains

| ID | Requirement |
| --- | --- |
| FR-WS-01 | An authenticated user can create, list, rename and delete workspaces; the creator becomes `OWNER`. |
| FR-WS-02 | Workspace membership roles are `OWNER` > `ADMIN` > `EDITOR` > `VIEWER`; role checks are enforced server-side on every mutation (editor can manage links, viewer is read-only, only owner/admin can invite or change settings). |
| FR-WS-03 | Members can be listed; a member can be removed (except the last owner); members can leave; ownership can be transferred via a dedicated endpoint. |
| FR-WS-04 | Invitations are created by owner/admin, delivered by email, validated via token, accepted/declined through `POST /workspaces/invitations/respond`; pending invitations can be revoked. |
| FR-WS-05 | Workspace settings (retention, notification and link defaults) persist via `PUT /workspaces/current/settings`. |
| FR-WS-06 | Custom domains can be created, listed, renamed/deleted; DNS verification is performed through `POST /domains/{id}/verify` with status persisted; duplicate hostnames are refused. |
| FR-WS-07 | Default domain for a workspace is created automatically and used when no domain is supplied. |

### 1.3 Links and lifecycle

| ID | Requirement |
| --- | --- |
| FR-LNK-01 | A link can be created with destination (http/https required), optional alias (3–64 chars `[A-Za-z0-9_-]`, not reserved, unique per domain), title, description, folder, campaign, tags, UTM parameters, fallback URL, preview flag and conversion tracking. |
| FR-LNK-02 | Creation validates destinations against SSRF policy: loopback, private, link-local and cloud-metadata addresses are rejected, including via DNS resolution and redirects. |
| FR-LNK-03 | Links support lifecycle states `DRAFT/PENDING/REJECTED/SCHEDULED/ACTIVE/DISABLED/EXPIRED/ARCHIVED/QUARANTINED/DELETED` with valid transitions; moving to trash is a status transition to `DELETED` (with `deletedAt`) that hides the link from default lists, and permanent deletion requires a trashed link plus `{confirmation:"DELETE"}`. |
| FR-LNK-04 | Optional `startsAt`/`expiresAt`, `maxClicks`, `oneTime`, `password`, `allowedCountries`/`blockedCountries`, `ipAllowlist`/`ipBlocklist` are persisted and enforced by the redirect runtime. |
| FR-LNK-05 | Links can be listed with pagination (page ≥1, limit 1–100), search, status/folder/tag/campaign filters and sorting; get/update/delete by ID enforce workspace scoping. |
| FR-LNK-06 | Updates increment `version` and append a `LinkRevision`; revision history is retrievable. |
| FR-LNK-07 | Duplicate creates a new link copying configuration with a new alias; bulk creates accept arrays with per-item validation; CSV import/export are supported. |
| FR-LNK-08 | Favorites toggle per user; folders and tags are CRUD-managed and scoped to workspace. |
| FR-LNK-09 | Redirect rules (`GET/PUT /links/{id}/rules`) support device/geo targeting with priority evaluation; simulation endpoint evaluates rules without redirecting. |
| FR-LNK-10 | Approval workflow: editor submits a link (`/submit`), approver decides via `/approvals/{id}/decision`; rejected links become `REJECTED`; approved links become `ACTIVE`. |
| FR-LNK-11 | Public abuse reporting (`POST /abuse`) records a report linked to a code/destination; admin can resolve it. |

### 1.4 Redirect runtime

| ID | Requirement |
| --- | --- |
| FR-RDR-01 | `GET /:code` on the short domain resolves the link, applies gates, records a click event and responds 302 to the destination. |
| FR-RDR-02 | Unknown code returns 404; disabled/deleted/suspended/quarantined links return the appropriate 404/410 behaviour without redirecting. |
| FR-RDR-03 | Scheduled links before `startsAt` do not redirect; expired links or links exceeding `maxClicks` stop redirecting; `oneTime` links allow a single successful click. |
| FR-RDR-04 | Password-protected links serve a gate page; `POST /:code/unlock` with the correct password sets a short-lived unlock cookie and redirects; wrong password is rejected with rate limiting. |
| FR-RDR-05 | Preview-enabled links serve an interstitial page disclosing the destination; bots and safe-page requests behave per contract (`docs/REDIRECT_CONTRACT.md`). |
| FR-RDR-06 | Geo/IP allow/block lists block or redirect to fallback; unhealthy destination with `useUnhealthyFallback` uses `fallbackUrl`. |
| FR-RDR-07 | Every successful/blocked redirect records a `ClickEvent` with timestamp, referrer, user agent, country, device, visitor hash; duplicate counting follows the documented dedupe window. |
| FR-RDR-08 | Redirect responses set no sensitive headers, include cache headers appropriate to gates, and resist open-redirect abuse (destination validated). |

### 1.5 QR codes

| ID | Requirement |
| --- | --- |
| FR-QR-01 | QR codes can be created for a link with style options (foreground/background, margin, error correction, optional logo); list/get/update/delete are workspace-scoped. |
| FR-QR-02 | QR export supports SVG/PNG/PDF; bulk generation and duplication work. |
| FR-QR-03 | Logo upload accepts common image types, stores safely, renders in PDF, and persists through the UI (DEF-002-adjacent UI check performed). |

### 1.6 Analytics, reports, conversions

| ID | Requirement |
| --- | --- |
| FR-ANL-01 | Dashboard and analytics endpoints return totals, timeseries and breakdowns (top links, referrers, countries, devices) scoped to workspace and time range; invalid ranges are rejected. |
| FR-ANL-02 | `POST /conversions` (public) records attributed conversions with optional value, deduplication and workspace validation; disabled conversion tracking is respected. |
| FR-ANL-03 | Reports can be saved, renamed and deleted; CSV export contains the data shown in the UI with proper escaping. |
| FR-ANL-04 | Reports can be shared through unguessable tokens (`GET /shared/{token}`) with read-only data; shares can be revoked. |
| FR-ANL-05 | Report schedules deliver recurring emails/digests to configured recipients; worker runs them on the fixed interval and records delivery. |
| FR-ANL-06 | Retention purges click events and health-check history older than the workspace retention window and is idempotent. |
| FR-ANL-07 | App admin overview aggregates cross-workspace metrics only for platform admins. |

### 1.7 Experiments, campaigns

| ID | Requirement |
| --- | --- |
| FR-EXP-01 | An experiment can be created on a link with ≥2 variants whose weights sum to 100, unique variant names, valid destinations; invalid dates (end ≤ start) are rejected. |
| FR-EXP-02 | Active experiments route traffic across variants according to weights; paused/draft experiments do not; results endpoint reports clicks, estimated visitors, conversions and rate per variant. |
| FR-EXP-03 | Winner can be set; experiment update/delete works; history is retained. |
| FR-CMP-01 | Campaigns support CRUD, goal definition (`PUT /goals`) with progress endpoint, link association (`PUT /links`) and duplication. |

### 1.8 Webhooks, API keys, integrations

| ID | Requirement |
| --- | --- |
| FR-WHK-01 | Webhooks can be created per workspace with HTTPS endpoint, subscribed events, optional secret; private/loopback endpoints are refused (SSRF policy). |
| FR-WHK-02 | Deliveries are signed with HMAC-SHA256 over the exact body with the webhook secret, retried with backoff, and recorded in delivery history with attempts/status. |
| FR-WHK-03 | Failed deliveries can be retried manually; webhook secrets can be rotated; a test event can be sent. |
| FR-WHK-04 | API keys can be created (name, expiry, quota), used as `Authorization: Bearer`, listed (secret shown once), rotated, revoked; usage is recorded and quota enforced. |
| FR-WHK-05 | Automated link health checks run daily (scheduled) and on demand (`POST /links/{id}/check`), storing results and notifying on broken/recovered transitions. |
| FR-WHK-06 | Notifications are listed, can be marked read (single/all); email digests and Slack/Sheets-style integrations are configured through workspace settings and dispatched by the worker. |
| FR-WHK-07 | Abusive links can be flagged; admin moderation actions record reasons and update link status (quarantine/disable). |

### 1.9 Platform, admin, security

| ID | Requirement |
| --- | --- |
| FR-PLT-01 | `/health` verifies database and Redis connectivity. |
| FR-PLT-02 | OpenAPI JSON and Swagger UI are served at `/api/v1/openapi.json` and `/docs`. |
| FR-PLT-03 | API errors use a stable envelope `{error:{code,message,requestId}}` for runtime errors and `{error:{code:"VALIDATION_ERROR",message,issues:{formErrors,fieldErrors}}}` for Zod validation failures, with status codes 400/401/403/404/409/422/429/500. |
| FR-PLT-04 | Rate limits: auth (platform-configurable, default 10/min; credential routes use strict bucket), API (default 120/min), creation (default 60/min), 2FA attempts (10/10min); limit responses are 429 with retry information. |
| FR-PLT-05 | Origin guard rejects cross-origin state-changing requests without matching Origin; CSRF token required on authenticated mutations; security headers (helmet) present; cookies httpOnly/SameSite. |
| FR-PLT-06 | Platform admin can view users/workspaces/links/domains/jobs/abuse/security events/audit logs, change platform settings, suspend users/workspaces, retry jobs and moderate links. |
| FR-PLT-07 | Audit logs capture security-relevant admin actions; security events capture blocked logins/abuse signals. |
| FR-PLT-08 | Registration toggle and rate-limit settings are configurable at runtime and take effect without restart. |

## 2. Non-functional requirements

Targets are stated for the local reference environment and are validated in docs 12–15 and 18.

| ID | Quality attribute | Requirement / target | Measurement method |
| --- | --- | --- | --- |
| NFR-PERF-01 | Redirect latency | p95 ≤ 100 ms, p99 ≤ 250 ms for cached-path redirects at 50 concurrent users, error rate < 1% | Load script against `go.localhost` |
| NFR-PERF-02 | API latency | Authenticated read endpoints p95 ≤ 300 ms; create-link p95 ≤ 500 ms under 20 concurrent users | Load script against `/api/v1` |
| NFR-PERF-03 | Throughput | ≥ 100 redirects/s sustained for 60 s without 5xx | Load script |
| NFR-REL-01 | Availability | Stack survives worker restart with no lost queued jobs; transient SMTP failure is retried by outbox; health checks recover after DNS/network errors | Integration/security suites |
| NFR-REL-02 | Data integrity | Duplicate aliases impossible (DB unique constraint); click counters consistent with events; retention idempotent | DB assertions |
| NFR-SEC-01 | Authentication | OWASP Top 10 (A01–A10) mitigations verified: RBAC on every route, SSRF-safe destination validation, CSRF/origin guard, secure cookies, rate limiting, no secret leakage in responses/logs | Security suite + probes |
| NFR-SEC-02 | Injection | No SQL injection via parameterised Prisma; XSS through titles/aliases escaped in UI; webhook body signature exactness | Security suite |
| NFR-SEC-03 | Secrets | API keys/webhook secrets shown once, hashed at rest, redacted from logs | Code review + runtime checks |
| NFR-USA-01 | Usability | Core flows completable without documentation; destructive actions require confirmation; errors actionable | Manual walkthrough |
| NFR-USA-02 | Accessibility | WCAG 2.1 AA-directed: no critical axe violations on login, dashboard, links, analytics; keyboard navigable forms; labels present | axe-core injection |
| NFR-COMP-01 | Compatibility | Works in current Chrome and Firefox engine; responsive at 375 px / 768 px / 1440 px widths | Browser checks |
| NFR-MAINT-01 | Static quality | TypeScript strict typecheck and ESLint pass with zero errors; no unhandled promise warnings during suites | `pnpm typecheck`, `pnpm lint` |
| NFR-PORT-01 | Deployability | Documented Docker Compose local stack starts; env schema validates cleanly; migrations apply from scratch | Migration/seed verification |
| NFR-REL-03 | Recovery | Manual health check transitions BROKEN→HEALTHY within 3 check attempts with notifications | Probe scripts |
| NFR-INT-01 | API contract | Runtime responses conform to OpenAPI for sampled endpoints; undefined API routes return 404 `NOT_FOUND` with `requestId` once authenticated (unauthenticated unknown paths return 401 from router-level auth) | Contract spot checks |

## 3. Constraints and assumptions

- External network access is required only for testing real destinations (example.com); occasional resolver stalls are treated as environmental, with bounded retries documented.
- Email verification is required before verified-gated actions (link management, dashboard data); login itself is permitted for unverified accounts, and the local Mailpit API (port 8025) is the only supported inbox.
- The worker is a native process in dev topology; suites that historically used `docker compose exec worker` were adapted (documented in 17-fixes-and-regression).
- Platform rate limits were temporarily raised for bulk suites and restored to defaults; tests that depend on limits create their own headroom.
- All personal data used in tests is synthetic (`@example.test` domains, generated aliases).
