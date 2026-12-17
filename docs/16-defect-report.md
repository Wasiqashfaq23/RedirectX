# 16 — Defect Report

| Field | Value |
| --- | --- |
| Machine-readable register | `docs/defects.csv` (same 8 defects, 12 fields each) |
| Date | 2026-12-17 |
| Total defects | **8** — Fixed **6**, Open **2** |
| Severity mix | High 3 (DEF-001, DEF-004, DEF-005); Medium 3 (DEF-002, DEF-006, DEF-007); Low 2 (DEF-003, DEF-008) |
| Type mix | Compatibility/Configuration 1 (DEF-001); Functional/API 2 (DEF-002, DEF-003); Accessibility 2; Performance 1; Security configuration 1; UI/Usability 1 |
| Found by phase | Baseline suites & probes: DEF-001, DEF-002; SQE case suite: DEF-003; performance suite: DEF-004; accessibility suite: DEF-005, DEF-006; security probe: DEF-007; manual/compatibility screenshots at 375 px: DEF-008 |

## 1. Summary table

| ID | Title | Type | Severity | Priority | Status | Detected in |
| --- | --- | --- | --- | --- | --- | --- |
| DEF-001 | Verification email delivery fails locally because SMTP_HOST=localhost resolves to IPv6 ::1 while Mailpit listens on 127.0.0.1 | Compatibility/Configuration | High | P1 | **Fixed** | Baseline integration/e2e execution (registration verification email) |
| DEF-002 | Repeated manual health-check requests within the same minute are deduplicated by jobId (second request silently dropped) | Functional | Medium | P1 | **Fixed** | Probe scripts/sqe/probe-health.ts and baseline investigation |
| DEF-003 | Admin moderation of a non-existent link returns 409 RESOURCE_CONFLICT instead of 404 NOT_FOUND | Functional/API Contract | Low | P2 | **Fixed** | First SQE case run, TC-ADM-007 |
| DEF-004 | Redirect path violates NFR-PERF-01 and NFR-PERF-03 on a hot link (p95 3.7 s at 50 concurrent; 30.9 rps sustained vs >=100 rps target) | Performance | High | P2 | **Open** | Performance suite scripts/sqe/perf.ts (PERF-REDIR-LOAD, PERF-REDIR-SUSTAINED) |
| DEF-005 | Sidebar toggle accessible name does not contain its visible label (axe label-content-name-mismatch, serious) on dashboard/links/analytics/settings | Accessibility | High | P1 | **Fixed** | Accessibility suite scripts/sqe/a11y.ts baseline axe run |
| DEF-006 | Public and login pages lack a main landmark and a #main skip-link target (axe region, skip-link, landmark-one-main, moderate) | Accessibility | Medium | P2 | **Fixed** | Accessibility suite scripts/sqe/a11y.ts baseline axe run |
| DEF-007 | Production web nginx config lacks clickjacking protection, CSP and Permissions-Policy headers (X-Frame-Options/CSP frame-ancestors missing) | Security Configuration | Medium | P1 | **Fixed** | Security suite scripts/sqe/security-extra.ts (SEC-HDR-WEB) config inspection |
| DEF-008 | Mobile app header truncates the current page title at 375 px ("Link" for "Links", "Overvi" for "Overview") | UI / Usability | Low | P2 | **Open** | Manual UI run (UI-018, UI-019) and compatibility screenshots (21-compat-mobile-links.png) at 375 px |

## 2. Open defects

- **DEF-004 (Performance, High, Open):** redirect throughput/latency targets NFR-PERF-01 and NFR-PERF-03 are not met on a hot link. It requires an architectural change in how clicks are counted/persisted and must be re-measured in a production-like topology. Details and metrics are in 12 and 17.
- **DEF-008 (UI/Usability, Low, Open):** at a 375 px viewport the top-bar page title is clipped ("Link" instead of "Links" in UI-018 and `18-mobile-links.png`, "Overvi" instead of "Overview" in UI-019 and `19-mobile-dashboard.png`, also visible in `21-compat-mobile-links.png`). Cosmetic only: no horizontal overflow and all controls remain usable. Not fixed because product code was out of scope for this submission.

## 3. Defect details

### DEF-001 — Verification email delivery fails locally because SMTP_HOST=localhost resolves to IPv6 ::1 while Mailpit listens on 127.0.0.1

| Field | Value |
| --- | --- |
| Type | Compatibility/Configuration |
| Severity / Priority | High / P1 |
| Status | **Fixed** |
| Requirement | FR-ACC-04, NFR-PORT-01 |
| Component | .env configuration / Mailpit transport |
| Detected in | Baseline integration/e2e execution (registration verification email) |
| Root cause | Node resolves localhost to ::1; Mailpit container publishes 127.0.0.1:1025 only → ECONNREFUSED ::1:1025; verification tokens never delivered locally. |
| Fix | Set SMTP_HOST=127.0.0.1 in .env (explicit IPv4), keeping Mailpit on loopback. |
| Verification / regression | All verification-email flows pass in final integration/e2e/cases runs (every seeded client verifies via Mailpit); security suite notification email checks pass. |

### DEF-002 — Repeated manual health-check requests within the same minute are deduplicated by jobId (second request silently dropped)

| Field | Value |
| --- | --- |
| Type | Functional |
| Severity / Priority | Medium / P1 |
| Status | **Fixed** |
| Requirement | FR-WHK-05, NFR-REL-03 |
| Component | apps/api/src/modules/integrations.ts health-check queue |
| Detected in | Probe scripts/sqe/probe-health.ts and baseline investigation |
| Root cause | Manual health-check enqueue used minute-bucketed jobId health-${linkId}-${minute}, colliding with BullMQ deduplication. |
| Fix | Manual requests use unique jobId health-${req.params.id}-manual-${Date.now()} (integrations.ts:201). |
| Verification / regression | TC-INT-003 passes (two manual checks in same minute enqueue two jobs); probe-health outputs post-1 202, post-2 202 and results:2 (test-results/probes/health.log). |

### DEF-003 — Admin moderation of a non-existent link returns 409 RESOURCE_CONFLICT instead of 404 NOT_FOUND

| Field | Value |
| --- | --- |
| Type | Functional/API Contract |
| Severity / Priority | Low / P2 |
| Status | **Fixed** |
| Requirement | FR-PLT-03, FR-WHK-07 |
| Component | apps/api/src/modules/admin.ts POST /admin/links/:id/moderate |
| Detected in | First SQE case run, TC-ADM-007 |
| Root cause | Handler used db.link.findUniqueOrThrow; Prisma P2025 is mapped by the error handler to 409 RESOURCE_CONFLICT. |
| Fix | Replaced with findUnique + explicit AppError(404, NOT_FOUND, Link not found) (admin.ts:152-153). |
| Verification / regression | TC-ADM-007 PASS in final run (220/220); admin moderation cases TC-ADM-006 also PASS. |

### DEF-004 — Redirect path violates NFR-PERF-01 and NFR-PERF-03 on a hot link (p95 3.7 s at 50 concurrent; 30.9 rps sustained vs >=100 rps target)

| Field | Value |
| --- | --- |
| Type | Performance |
| Severity / Priority | High / P2 |
| Status | **Open** |
| Requirement | NFR-PERF-01, NFR-PERF-03 |
| Component | apps/api/src/services/redirect.ts redirect click transaction |
| Detected in | Performance suite scripts/sqe/perf.ts (PERF-REDIR-LOAD, PERF-REDIR-SUSTAINED) |
| Root cause | Every redirect runs a transaction holding SELECT ... FOR UPDATE on the Link row, re-reads workspace/settings FOR SHARE, increments clickCount and inserts ClickEvent synchronously → clicks on one link are serialised; additional bottleneck from local dev topology (tsx dev server, local container DB). |
| Fix | Not fixed in this cycle (requires architectural change: buffered click accounting/async event writes or lock only for capped links; production build and isolated load test). |
| Verification / regression | test-results/perf/results.json: PERF-REDIR-LOAD 447 req, 22.4 rps, p95 3707.68 ms, p99 3957 ms, error 0.224% FAIL; PERF-REDIR-SUSTAINED 1856 req, 30.9 rps, p95 1730.1 ms FAIL; sequential baseline p95 106.43 ms. NFR-PERF-02 API read/create PASS. |

### DEF-005 — Sidebar toggle accessible name does not contain its visible label (axe label-content-name-mismatch, serious) on dashboard/links/analytics/settings

| Field | Value |
| --- | --- |
| Type | Accessibility |
| Severity / Priority | High / P1 |
| Status | **Fixed** |
| Requirement | NFR-USA-02 (WCAG 2.5.3 Label in Name) |
| Component | apps/web/src/layouts/AppLayout.tsx sidebar toggle button |
| Detected in | Accessibility suite scripts/sqe/a11y.ts baseline axe run |
| Root cause | Button had fixed aria-label="Toggle sidebar" while visible text was "Collapse sidebar", so the accessible name omitted the visible text. |
| Fix | aria-label now switches between Expand sidebar / Collapse sidebar to match visible text and adds aria-expanded (AppLayout.tsx:176). |
| Verification / regression | Final axe run: 4/4 app pages 0 violations (test-results/a11y/results.json); manual UI 21/21 and browser-ui 14/14 PASS after fix. |

### DEF-006 — Public and login pages lack a main landmark and a #main skip-link target (axe region, skip-link, landmark-one-main, moderate)

| Field | Value |
| --- | --- |
| Type | Accessibility |
| Severity / Priority | Medium / P2 |
| Status | **Fixed** |
| Requirement | NFR-USA-02 (landmarks, bypass blocks) |
| Component | apps/web/src/pages/Public.tsx, apps/web/src/pages/AuthPage.tsx |
| Detected in | Accessibility suite scripts/sqe/a11y.ts baseline axe run |
| Root cause | Global skip link targets #main, but public <main> elements had no id and AuthPage rendered a <div class="auth-card"> with no <main> at all. |
| Fix | Added id="main" to six public <main> elements; changed AuthPage wrapper to <main id="main" className="auth-card"> (AuthPage.tsx:87). |
| Verification / regression | Final axe run: landing and login 0 violations; login Tab stop check A11Y-CHK-04 PASS; manual UI 21/21 PASS. |

### DEF-007 — Production web nginx config lacks clickjacking protection, CSP and Permissions-Policy headers (X-Frame-Options/CSP frame-ancestors missing)

| Field | Value |
| --- | --- |
| Type | Security Configuration |
| Severity / Priority | Medium / P1 |
| Status | **Fixed** |
| Requirement | FR-PLT-05, NFR-SEC-01 (A05 Security Misconfiguration) |
| Component | apps/web/nginx.conf |
| Detected in | Security suite scripts/sqe/security-extra.ts (SEC-HDR-WEB) config inspection |
| Root cause | nginx.conf only set X-Content-Type-Options and Referrer-Policy; app UI could be framed and browser features unrestricted. (Vite dev server on :5173 also sends no headers, which is expected for dev.) |
| Fix | Added X-Frame-Options: DENY, Content-Security-Policy: frame-ancestors none, Permissions-Policy camera/microphone/geolocation disabled (nginx.conf:10-13). |
| Verification / regression | SEC-HDR-WEB-PROD PASS in test-results/security-extra/results.json (12/12); note: nginx Docker image not rebuilt/exercised in this run (see 09). |



### DEF-008 — Mobile app header truncates the current page title at 375 px ("Link" for "Links", "Overvi" for "Overview")

| Field | Value |
| --- | --- |
| Type | UI / Usability |
| Severity / Priority | Low / P2 |
| Status | **Open** |
| Requirement | NFR-USA-02 (responsive usability) |
| Component | apps/web/src/layouts/AppLayout.tsx top bar |
| Detected in | Manual UI run (UI-018, UI-019) and compatibility screenshots (21-compat-mobile-links.png) at 375 px |
| Root cause | At a 375 px viewport the top bar does not give the current page title enough width next to the menu button, search, notifications and account menu, so the title text is clipped without wrapping or ellipsis. |
| Fix | Not fixed in this submission (product code not modified; visual/cosmetic issue only). Suggested: truncate with ellipsis, hide the title or collapse secondary controls at narrow widths. |
| Verification / regression | Open. Visible in docs/evidence/screenshots/18-mobile-links.png ("Link"), 19-mobile-dashboard.png ("Overvi") from the 2026-12-17 20:25 manual run and 21-compat-mobile-links.png from the 09:44 compatibility run. Manual assertions (UI-018/UI-019) still pass because scrollWidth 375 = innerWidth 375; no horizontal overflow, clipping only. |

## 4. Notes on findings that were NOT logged as product defects

- **Unverified login succeeds by design:** login returns 200 for unverified accounts, but verified-gated API routes return 403 `EMAIL_UNVERIFIED` (`middleware/auth.ts` `verified`); dashboard skips workspace calls and UI shows the verify banner. The initial test expectation was corrected to assert this real control boundary (TC-ACC-010). Requirement FR-ACC-05 wording in `docs/02` was aligned.
- **Email verification mandatory for login** was never implemented that way; not logged as a defect because verification gates the sensitive actions consistently across UI and API.
- **Validation error envelope lacks `requestId`:** Zod 422 responses include `issues` instead of `requestId`; FR-PLT-03 was amended. Logged as a future consistency recommendation (21), not a defect.
- **API keys require `X-Workspace-Id`:** documented in `docs/API.md` line 9; test clients were corrected to send it.
- **Scheduled-suite 429 once:** caused by leftover Redis `limit:*` counters from the previous suite; flushing keys between suites resolved it. Not a product defect (rate limiting worked as configured).
