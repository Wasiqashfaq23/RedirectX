# 09 — Traceability Matrix

| Field | Value |
| --- | --- |
| Project | ScaleLink (link management, redirects, analytics, integrations) |
| Baseline commit | `4cc0ebe` (working tree also contains SQE fixes listed in 17) |
| Requirement catalog | `docs/02-system-requirements.md` (66 functional `FR-*`, 15 non-functional `NFR-*`) |
| Test cases | `docs/08-test-cases.csv` (220 executable cases, all PASS), baseline suites in `test-results/automated/`, manual cases `UI-001..UI-021`, performance `PERF-*`, accessibility `A11Y-*`/`A11Y-CHK-*`, compatibility `COMPAT-*`, security `SEC-*` |
| Date | 2026-12-17 |

**Legend:** `Verified` = directly exercised by at least one passing test with evidence; `Partial` = primary behavior verified but an aspect is environment-limited or not executed; `Not met` = executed and failed against the threshold (defect raised); `Not executed` = no valid environment/execution.

## 1. Functional requirements

| Requirement | Summary | Verifying test cases / evidence | Status |
| --- | --- | --- | --- |
| FR-ACC-01 | Registration fields and limits | TC-ACC-001..005, TC-ACC-031, e2e registration flow | Verified |
| FR-ACC-02 | Registration validation and duplicate conflict | TC-ACC-001..006, TC-ACC-029 | Verified |
| FR-ACC-03 | Registration toggle respected | TC-ACC-007, TC-ADM-014, TC-ADM-015 | Verified |
| FR-ACC-04 | Verification email and single-use token | TC-ACC-008, TC-ACC-009, TC-ACC-010; verification used by every seeded client | Verified |
| FR-ACC-05 | Login rules, generic 401, auth rate limit | TC-ACC-010..012, tests/security-runtime.ts #17 (`ok 17 configured authentication rate limit rejects excess attempts`) | Verified |
| FR-ACC-06 | Cookie sessions, /me, logout, logout-all, session list/revoke | TC-ACC-013..017, TC-ACC-031, e2e session checks, SEC-COOKIE-01 | Verified |
| FR-ACC-07 | Password reset token flow and session revocation | TC-ACC-018..021, e2e change-password checks | Verified |
| FR-ACC-08 | TOTP 2FA setup/enable/login/recovery/disable | TC-ACC-022 | Verified |
| FR-ACC-09 | Email change and account preferences | TC-ACC-023..027, e2e email change | Verified |
| FR-ACC-10 | Account export and deletion | TC-ACC-028, account deletion used by every suite teardown (e2e "new owner deletes workspace") | Verified |
| FR-ACC-11 | Origin guard + CSRF token on authenticated mutations | TC-PLT-005, TC-PLT-006, SEC-CSRF-01, SEC-ORIGIN-01, e2e CSRF checks | Verified |
| FR-WS-01 | Workspace CRUD, creator is OWNER | TC-WS-001..004, UI-012 | Verified |
| FR-WS-02 | Role hierarchy enforced server-side | TC-WS-005, 007..013, 019, 025, 026, 029; TC-ANL-019; TC-CMP-006; TC-WHK-011, 012, 023 | Verified |
| FR-WS-03 | Members list/removal/leave, ownership transfer | TC-WS-005, 018, 019, 020, 030; e2e transfer ownership and workspace deletion | Verified |
| FR-WS-04 | Invitations create/accept/decline/revoke and expiry | TC-WS-006, 007, 008, 014..017; e2e invite/accept/revoke; remaining #56 invitation expiration sweep | Verified |
| FR-WS-05 | Workspace settings persistence and validation | TC-WS-011..013 | Verified |
| FR-WS-06 | Custom domains CRUD, verification, duplicate rules | TC-WS-021..027; e2e custom domain flows | Verified |
| FR-WS-07 | Default domain auto-created and applied | TC-LNK-001, TC-WS-021, remaining #11 default domain applied | Verified |
| FR-LNK-01 | Link creation, alias boundaries/uniqueness/reserved | TC-LNK-001..008, UI-007 | Verified |
| FR-LNK-02 | Destination SSRF/scheme validation | TC-LNK-009..014, TC-LNK-037, TC-EXP-005, TC-WHK-003/013, SEC-DEST-01..04 | Verified |
| FR-LNK-03 | Link lifecycle states, trash, permanent delete | TC-LNK-018, TC-RDR-003..007, TC-RDR-019, TC-LNK-033/034; existing e2e lifecycle flows | Verified |
| FR-LNK-04 | Scheduling, caps, password, geo/IP restrictions persisted and enforced | TC-LNK-015, TC-RDR-004..010, 013, 014, 020; UI-015; remaining #17..20 country/IP checks | Verified |
| FR-LNK-05 | List/filter/search/pagination and workspace scoping | TC-LNK-016, 022..025, 028, 029, TC-WS-028, UI-006, UI-008 | Verified |
| FR-LNK-06 | Version increments and revision history | TC-LNK-017; remaining workspace isolation PATCH links | Verified |
| FR-LNK-07 | Duplicate, bulk operations, CSV import/export | TC-LNK-019..021, 026..029; e2e CSV export/import | Verified |
| FR-LNK-08 | Favorites, folders, tags | TC-LNK-030..032; e2e favorites/folders/tags | Verified |
| FR-LNK-09 | Redirect rules + simulation | TC-LNK-035..037; browser-ui #3/#4 context rules; UI-009 | Verified |
| FR-LNK-10 | Approval workflow | TC-LNK-033, TC-LNK-034 | Verified |
| FR-LNK-11 | Abuse reporting and admin resolution | TC-INT-006, 009, 010, TC-ADM-013 | Verified (API); public abuse page not manually walked through |
| FR-RDR-01 | Active redirect 302, click recording | TC-RDR-001, 012, 016; PERF-REDIR-*; UI-015 | Verified |
| FR-RDR-02 | Unknown/disabled/deleted link behavior | TC-RDR-002, 003, 019; UI-016 | Verified |
| FR-RDR-03 | Schedule, expiry, maxClicks, oneTime | TC-RDR-004, 005, 006, 007; remaining #53 expired transition | Verified |
| FR-RDR-04 | Password gate and unlock | TC-RDR-008, 009, 010; UI-015; all 20 SQE RC cases exercise gate HTML | Verified |
| FR-RDR-05 | Preview interstitial | TC-RDR-011 | Verified |
| FR-RDR-06 | Geo/IP gates and unhealthy fallback | TC-RDR-013, 014, 015, 020; remaining #16..21 | Verified |
| FR-RDR-07 | ClickEvent fields, dedupe and counting | TC-RDR-012; TC-ANL-001/021; remaining #21..23; existing integration click-count checks | Verified |
| FR-RDR-08 | Redirect cache/referrer headers, open-redirect resistance | TC-RDR-016, TC-RDR-017, SEC-DEST-01..04 | Verified |
| FR-QR-01 | QR CRUD, styling, scoping | TC-LNK-038..040, UI-014; remaining workspace isolation QR PATCH | Verified |
| FR-QR-02 | QR SVG/PNG/PDF export, bulk generation | TC-LNK-041, 042; existing e2e/remaining QR flows | Verified |
| FR-QR-03 | QR logo upload persists and renders | browser-ui #11 (`ok 11 QR logo file upload persists through UI`) | Verified |
| FR-ANL-01 | Analytics totals/series/breakdowns, range validation | TC-ANL-001..005, 007, 021; UI-010; remaining #21, #47 | Verified |
| FR-ANL-02 | Conversion ingestion, validation, dedupe | TC-ANL-008..011; existing integration conversion checks | Verified |
| FR-ANL-03 | Saved reports CRUD and CSV export | TC-ANL-006, 012, 013, 018, 019; browser-ui #10 campaign report download | Verified |
| FR-ANL-04 | Shared report tokens and revocation | TC-ANL-014, 015 | Verified |
| FR-ANL-05 | Report schedules and worker delivery | TC-ANL-016, 017; scheduled suite (`ok scheduled report email ... 2 attachment(s)`) | Verified |
| FR-ANL-06 | Retention purge idempotent | tests/security-runtime.ts #6..9; remaining #55 | Verified |
| FR-ANL-07 | Platform-admin aggregate overview | TC-ADM-001; UI-020 | Verified |
| FR-EXP-01 | Experiment creation validation | TC-EXP-001..005 | Verified |
| FR-EXP-02 | Experiment routing and per-variant results | TC-EXP-006, 007; browser-ui #14; remaining #25..27 | Verified |
| FR-EXP-03 | Pause, winner, end | TC-EXP-008; remaining #27 ended experiment stops routing immediately | Verified |
| FR-CMP-01 | Campaign CRUD, goals, link association, duplication | TC-CMP-001..006; remaining #13, #23; browser-ui #9 | Verified |
| FR-WHK-01 | Webhook creation, event validation, SSRF refusal | TC-WHK-001..005, 013 | Verified |
| FR-WHK-02 | Signed delivery, retry history | TC-WHK-008, 009; remaining #57..59; security-suite secret redaction #60; scheduled webhook sweep | Verified |
| FR-WHK-03 | Manual retry, secret rotation, test event | TC-WHK-006..009; browser-ui #13 | Verified |
| FR-WHK-04 | API keys scopes/rotation/revocation/quota/usage | TC-WHK-014..025; remaining #28..30; UI-013; SEC-KEY-01 | Verified |
| FR-WHK-05 | Daily/on-demand health checks and notifications | TC-INT-001..005; probe-health; probe-recovery; remaining #50; security #10, #11. Notification suppression on repeated same-state checks: **NOT TESTED** (gap 7) | Verified for checks and transition notifications; suppression not tested |
| FR-WHK-06 | Notifications and digest/integration settings | TC-INT-006..008; security #12, #13; remaining #51, #54; scheduled digest suite; e2e notification filter | Partial — Slack/Sheets external delivery not exercised (no external services) |
| FR-WHK-07 | Abuse flagging and admin moderation | TC-INT-006, TC-ADM-006, 007, 013 | Verified |
| FR-PLT-01 | /health verifies DB + Redis | TC-PLT-001, TC-INT-001 | Verified |
| FR-PLT-02 | OpenAPI JSON and Swagger UI | TC-PLT-002, TC-PLT-003 | Verified |
| FR-PLT-03 | Error envelopes and status codes | TC-PLT-004, 010, 012, SEC-ERR-01; envelope expectations aligned to implementation (validation errors use `issues`) | Verified |
| FR-PLT-04 | Rate limits (auth, API, creation, 2FA, redirect anti-abuse) | tests/security-runtime.ts #17; PERF-REDIR-LIMIT (120 x 302 then 5 x 429); existing suite rate-limit cases | Verified |
| FR-PLT-05 | Origin guard, CSRF, helmet headers, secure cookies | TC-PLT-005, 006, TC-ACC-030, SEC-HDR-API, SEC-HDR-WEB-PROD (DEF-007), SEC-COOKIE-01, SEC-CSRF-01, SEC-ORIGIN-01 | Verified (with DEF-007 fixed) |
| FR-PLT-06 | Platform admin views and actions | TC-ADM-001..015; UI-020 | Verified |
| FR-PLT-07 | Audit logs and security events | TC-ADM-009, TC-ADM-010; e2e audit CSV export | Verified |
| FR-PLT-08 | Runtime registration toggle and rate-limit settings | TC-ACC-007, TC-ADM-014, TC-ADM-015 | Verified |

## 2. Non-functional requirements

| Requirement | Verifying evidence | Status |
| --- | --- | --- |
| NFR-PERF-01 Redirect latency p95 ≤ 100 ms / p99 ≤ 250 ms at 50 concurrent | PERF-REDIR-LOAD: p95 3707.68 ms, p99 3957.00 ms (447 requests, 22.4 rps) → **DEF-004** | Not met |
| NFR-PERF-02 API read p95 ≤ 300 ms, create p95 ≤ 500 ms at 20 concurrent | PERF-API-READ p95 286.62 ms (982 req); PERF-API-CREATE p95 401.54 ms (663 req) | Met |
| NFR-PERF-03 ≥ 100 redirects/s sustained 60 s without 5xx | PERF-REDIR-SUSTAINED: 30.9 rps over 60 s, 0% errors → **DEF-004** | Not met |
| NFR-REL-01 Availability across worker restart / SMTP retry / health recovery | tests/security-runtime.ts #14..16; remaining #57..59; probe-recovery log; scheduled suite | Verified |
| NFR-REL-02 Data integrity (alias uniqueness, click counters, retention idempotence) | TC-LNK-008, TC-RDR-006/007, TC-ANL-009; security #6..9; existing integration concurrency checks | Verified |
| NFR-REL-03 Manual check BROKEN→HEALTHY recovery | probe-health (`post-1 202 post-2 202`), probe-recovery (`1.3s broken observed`, `post check 2 202`, `2.6s healthy observed`, notification notes include Destination recovered) | Verified |
| NFR-SEC-01 OWASP-aligned authentication/authorization | tests/security-runtime.ts 17/17, SQE security cases, SEC-* (see 13) | Verified |
| NFR-SEC-02 Injection/XSS/webhook signature | SEC-XSS-01, destination/SSRF suites, baseline security + remaining signature checks | Verified |
| NFR-SEC-03 Secrets shown once, hashed, redacted | TC-WHK-001/002/014, SEC-KEY-01, security #60 structured log redaction | Verified |
| NFR-USA-01 Core flows usable, destructive confirmation, actionable errors | Manual UI 21/21 (`test-results/manual/results.json`); TC-WS-004, TC-LNK-018 confirmation requirements | Verified |
| NFR-USA-02 WCAG 2.1 AA-directed, axe clean on key pages | axe-core 4.14.1: 6 pages, 0 violations after DEF-005/DEF-006 fixes; 4/4 structural checks (see 14) | Met after fixes |
| NFR-COMP-01 Chrome and Firefox current engines; 375/768/1440 responsive | COMPAT-* 40/40 in Chrome at 375/768/1024/1440/1920; dark scheme pass; **Firefox NOT EXECUTED** (binary not installed) | Partial |
| NFR-MAINT-01 Typecheck + lint clean | `test-results/automated/typecheck.log` exit 0; `lint.log` exit 0 after adding test-script headers | Met |
| NFR-PORT-01 Compose stack, env validation, migrations from scratch | Env schema validation exercised by security #1..5 (invalid keys fail startup); migrations/seed applied during setup; **full Docker Compose build/up not executed** (native dev stack used) | Partial |
| NFR-INT-01 OpenAPI contract and undefined route handling | TC-PLT-002 (OpenAPI published), TC-PLT-004 (404 NOT_FOUND + requestId for authenticated unknown route), TC-PLT-010 (validation issues) | Verified for sampled endpoints; full schema diff not executed |

## 3. Coverage gaps and partial verifications

1. **Redirect performance (DEF-004, open):** NFR-PERF-01 and NFR-PERF-03 failed in the local dev topology on a single hot link. Root cause is the per-click `FOR UPDATE` transaction serialising redirects (details in 12 and 16).
2. **Firefox:** no Firefox/Gecko binary exists in the environment; NFR-COMP-01 Firefox leg is NOT EXECUTED. Chromium 375/768/1024/1440/1920 checks all pass.
3. **Docker Compose image build:** the stack ran as native dev processes (`pnpm dev`) with Postgres/Redis/Mailpit containers; `apps/web/Dockerfile`/`nginx.conf` were verified by config inspection (DEF-007) but the production nginx image was not rebuilt and exercised in this run.
4. **External integrations:** real SMTP delivery, DNS verification/propagation, Slack/Sheets delivery, public DNS/TLS/HSTS were out of local scope (documented environment limitations).
5. **Public abuse page UI:** abuse reporting is verified through API cases (TC-INT-006/009/010, TC-ADM-013); the public `/abuse` form was not part of the manual UI walkthrough.
6. **No third-party penetration test or dependency-vulnerability scan** was executed; security coverage is functional/DAST-style black-box testing plus code inspection.
7. **Health notification suppression on unchanged status is NOT TESTED.** Existing tests verify that BROKEN and recovered transition notifications are delivered (`tests/security-runtime.ts` #10–11, `scripts/sqe/probe-recovery.ts`), but no test asserts that a repeated check with no status change (e.g. BROKEN→BROKEN or HEALTHY→HEALTHY) does *not* create a duplicate notification. Requirement FR-WHK-05 says notifications are sent on broken/recovered transitions; the negative/suppression behaviour remains unverified.
