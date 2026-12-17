# 07 — Test Design

This document records the concrete techniques used to derive the cases in 08-test-cases.csv. Case IDs follow `TC-<GROUP>-<nnn>`. Groups: ACC, WS, LNK, RDR, QR, ANL, EXP, CMP, WHK, INT, ADM, PLT, UI.

## 1. Equivalence partitioning and boundary values

### 1.1 Password policy (`password = 12..128`)

| Class | Values tested | Expected |
| --- | --- | --- |
| Invalid empty | `""` | 422 validation |
| Invalid short | 11 chars | 422 |
| Lower boundary | exactly 12 chars | accepted |
| Nominal | 16 chars with mixed classes | accepted |
| Upper boundary | exactly 128 chars | accepted |
| Invalid long | 129 chars | 422 |

Cases: TC-ACC-002 (11-char rejected), TC-ACC-003 (12-char accepted), TC-ACC-004 (129-char rejected), TC-ACC-021 (reset below policy), TC-ACC-025 (change password enforces current password).

### 1.2 Alias policy (`^[A-Za-z0-9_-]{3,64}$`, not reserved, unique per domain)

| Class | Values tested |
| --- | --- |
| Too short | 2 chars → 422 |
| Minimum | 3 chars `abc` → accepted |
| Maximum | 64 chars → accepted |
| Too long | 65 chars → 422 |
| Illegal chars | `ab!c`, space, `ab/c` → 422 |
| Reserved | reserved list contains words such as admin/api/login (see `packages/validation`); uppercase variant also reserved |
| Duplicate | same code twice on same domain → 409 |
| Case sensitivity | codes are matched case-insensitively for uniqueness (normalised) |

Cases: TC-LNK-002 (3-char accepted), TC-LNK-003 (2-char rejected), TC-LNK-004 (64-char accepted), TC-LNK-005 (65-char rejected), TC-LNK-006 (illegal characters), TC-LNK-007 (reserved alias), TC-LNK-008 (duplicate alias on same domain); redirect behaviour of an alias: TC-RDR-001..003.

### 1.3 Pagination (`page ≥ 1`, `1 ≤ limit ≤ 100`)

0 page, negative limit, limit 101, limit 0, limit 1, limit 100, default. Cases: TC-LNK-022 (list pagination honours limit and metadata), TC-LNK-023 (list rejects limit above 100).

### 1.4 Click cap and expiry boundaries

`maxClicks=1` and `oneTime` links: click #1 allowed, #2 blocked. `expiresAt`: now−1s blocked; now+60s allowed; exact boundary observed within test tolerance. Cases: TC-RDR-004 (scheduled future link not yet available), TC-RDR-005 (expired link returns 410), TC-RDR-006 (link at maxClicks stops redirecting), TC-RDR-007 (one-time link permits exactly one successful redirect).

## 2. Decision tables

### 2.1 Redirect gate decision table

| # | Active | Within schedule | Under cap | Password | Country allowed | Expected |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | yes | yes | yes | none | yes | 302 + ClickEvent |
| 2 | no/disabled | — | — | — | — | 404/410, no event |
| 3 | yes | before start | — | — | — | 404/not-yet-active |
| 4 | yes | expired | — | — | — | 410 + no redirect |
| 5 | yes | yes | at cap | — | — | 410/429-style gate |
| 6 | yes | yes | yes | set | unset cookie | HTML gate page, no redirect |
| 7 | yes | yes | yes | set, wrong unlock | — | 401/423-style rejection |
| 8 | yes | yes | yes | set, correct unlock | — | 302 + unlock cookie |
| 9 | yes | yes | — | — | blocked country | fallback or block response |

Cases: TC-RDR-001..020 cover the full redirect register: active/unknown/disabled/scheduled/expired (001–005), caps (006–007), password/unlock (008–010), preview and click recording (011–012), IP allow/block lists (013–014), rule fallback (015), cache/referrer headers (016), visitor stylesheet (017), destination update (018), deleted link (019), allowed-countries gate (020). Country-based rows use a spoofed header only if the runtime trusts proxies; otherwise asserted as environment-limited and documented.

### 2.2 Role/action authorization table (`OWNER/ADMIN/EDITOR/VIEWER` × action)

Actions sampled: invite, settings update, member remove, domain create, link create, link delete, webhook create, API key create, report share, admin endpoints. Expected: OWNER/ADMIN allowed for administrative actions; EDITOR allowed for content actions; VIEWER read-only; non-member denied. Cases: TC-WS-007 (viewer cannot invite), TC-WS-008 (editor cannot invite), TC-WS-009 (viewer cannot create links), TC-WS-010 (editor can create/update links), TC-WS-011 (editor cannot change workspace settings), TC-WS-012 (settings persist for admins), TC-WS-019 (viewer cannot remove members), TC-WS-025 (editor cannot manage domains), TC-WS-026 (viewer cannot delete a domain), TC-ANL-019 (viewer cannot create saved reports), TC-CMP-006 (viewer cannot create campaigns), TC-WHK-011 (editor cannot manage webhooks), TC-WHK-012 (viewer cannot read webhooks), TC-WHK-023 (editor cannot manage API keys), TC-WHK-016/017 (API-key scope), TC-ADM-002 (non-admin denied admin API), TC-PLT-011/012 (viewer read access and consistent authorization error envelope).

## 3. State-transition testing

### 3.1 Link lifecycle

`DRAFT → PENDING → ACTIVE/REJECTED`, `ACTIVE → DISABLED → ACTIVE`, `ACTIVE → EXPIRED` (time), `* → ARCHIVED`, `* → DELETED` (soft). Invalid transitions (e.g., approve a DRAFT directly where workflow requires submit) are attempted and expected to fail. Cases: TC-LNK-017 (update increments version and writes revision), TC-LNK-018 (trash then permanent delete), TC-LNK-025 (status filter returns only that status), TC-LNK-033 (submit/approve becomes ACTIVE), TC-LNK-034 (rejected link returns to REJECTED), TC-RDR-003 (disabled link does not redirect), TC-RDR-005 (expired link returns 410), TC-RDR-019 (deleted link stops redirecting).

### 3.2 Experiment lifecycle

`DRAFT → ACTIVE → COMPLETED` (winner), weight edits while active, delete cascade of variants. Cases: TC-EXP-001 (weights sum to 100), TC-EXP-002 (weights not summing to 100 rejected), TC-EXP-003 (at least two variants), TC-EXP-004 (end date before start rejected), TC-EXP-005 (variant destination SSRF-checked), TC-EXP-006 (results per variant), TC-EXP-007 (active experiment routes traffic), TC-EXP-008 (pause and winner assigned).

### 3.3 Health state

`UNKNOWN → HEALTHY/BROKEN → HEALTHY` with notifications only on transitions (not on repeated same state). Cases: TC-INT-001 (manual health check accepted and queued), TC-INT-002 (result persisted in history), TC-INT-003 (two manual checks in the same minute, DEF-002 regression), TC-INT-004 (health history scoped to workspace), TC-INT-005 (unknown link history returns 404); transition notifications are exercised by `tests/security-runtime.ts` (#10 broken, #11 recovered) and `scripts/sqe/probe-recovery.ts`. **Not tested:** that notifications are suppressed on repeated checks with no status change — recorded as NOT TESTED in 09 and 18.

## 4. Use-case (journey) design

Journeys exercised end-to-end (API where possible, browser for UI-specific steps):

1. Register → verify email (Mailpit) → login → create workspace → create link → open short URL → click recorded → analytics shows click.
2. Invite member → accept → role restrictions observed → remove member.
3. Create password link → unlock → click counted once.
4. Create experiment with two variants → visit N times → results show distribution → set winner.
5. Configure webhook → trigger link creation event → verify HMAC → retry failed delivery.
6. Create API key → use bearer to create link → quota/usage visible → rotate → old key rejected.
7. Schedule report → worker delivers email to Mailpit → share report → public token read-only.
8. Submit link for approval → approve → active; reject path.
9. Enable 2FA → login with code → recovery code → disable.
10. Admin suspends user → user sessions invalidated → admin audit log entry.

Cases (matched by title; these are the real CSV IDs for each journey):

1. TC-ACC-003 (register), TC-ACC-008/009 (verification tokens), TC-ACC-010 (unverified gating), TC-ACC-031 (session/CSRF cookies), TC-WS-001 (workspace creation), TC-LNK-001 (create link), TC-RDR-001 (redirect), TC-RDR-012 (click recorded), TC-ANL-001 (analytics totals).
2. TC-WS-014 (invitation acceptance), TC-WS-015 (decline), TC-WS-016 (revoke), TC-WS-018 (member removal revokes access), TC-WS-007/008/009/011/019 (role restrictions), TC-WS-030 (member leaves).
3. TC-RDR-008 (gate page), TC-RDR-009 (wrong password), TC-RDR-010 (correct password unlocks), TC-RDR-012 (click recorded).
4. TC-EXP-001 (valid weights), TC-EXP-006 (per-variant results), TC-EXP-007 (routing), TC-EXP-008 (pause and winner).
5. TC-WHK-001 (secret returned once), TC-WHK-006 (secret rotation), TC-WHK-008 (test delivery queued), TC-WHK-009 (manual retry of unknown delivery rejected).
6. TC-WHK-014 (API key secret once), TC-WHK-017 (write scope creates link), TC-WHK-020 (daily quota enforced), TC-WHK-021 (usage recorded), TC-WHK-018 (rotation invalidates previous secret).
7. TC-ANL-012 (saved report create/list), TC-ANL-014 (shared report token read-only), TC-ANL-015 (revoked share unavailable), TC-ANL-016 (schedule create/delete); worker email delivery is covered by `tests/scheduled.ts` and `tests/e2e.ts`, not by a TC case.
8. TC-LNK-033 (submit/approve), TC-LNK-034 (reject).
9. TC-ACC-022 (two-factor lifecycle: setup, enable, login, recovery, disable).
10. TC-ADM-004 (suspension invalidates user sessions), TC-ADM-005 (workspace suspension blocks API), TC-ADM-009 (audit logs record key/moderation actions), TC-ADM-010 (security events endpoint).

## 5. Negative and security design

- Parameter tampering: ids from a second workspace on every `/links/{id}` family route, reports, qr, webhooks, api-keys, domains.
- Input abuse: oversized JSON (>1 MB), wrong content type, malformed JSON, prototype-pollution-style keys, NaN/Infinity values, arrays where strings expected.
- Auth abuse: expired/malformed session cookie, reused verification/reset token, login before verification, 2FA brute force, CSRF missing token, cross-origin Origin header.
- SSRF matrix: `http://127.0.0.1`, `http://localhost`, `http://10.0.0.1`, `http://169.254.169.254`, `http://[::1]`, DNS name resolving to private (e.g., `localtest.me` if resolving) — expected 422/blocked; `https://example.com` allowed.
- Header/secret checks: API key shown once; webhook secret returned once; logs do not contain cookie/auth headers (existing redaction test); error bodies do not echo secrets.

Cases (matched by title):

- Parameter tampering / cross-workspace ids: TC-WS-028 (cross-workspace link access denied), TC-WS-029 (foreign workspace header rejected), TC-LNK-021 (bulk update rejects foreign link ids), TC-ANL-011 (conversion cannot target foreign link), TC-WHK-025 (API key cannot read another workspace), TC-INT-004 (health history scoped), TC-PLT-011 (viewer read access).
- Input abuse: TC-PLT-007 (oversized JSON rejected), TC-ACC-029 (malformed JSON rejected without crash), TC-PLT-010 (validation errors include field details), TC-LNK-028 (malformed CSV import rejected), TC-WHK-004 (unknown event name), TC-WHK-005 (empty events array).
- Auth abuse: TC-PLT-005 (missing CSRF token rejected), TC-PLT-006 (foreign origin rejected), TC-PLT-009 (unauthenticated link listing rejected), TC-ACC-013 (unauthenticated /auth/me rejected), TC-ACC-009 (verification token single use), TC-ACC-019 (password reset invalid token), TC-ACC-011/012 (generic 401 for wrong password/unknown email), TC-WHK-024 (invalid bearer rejected), TC-WHK-022 (expired API key rejected), TC-WHK-019 (revoked API key blocked).
- SSRF matrix: TC-LNK-011 (loopback), TC-LNK-012 (localhost), TC-LNK-013 (cloud metadata), TC-LNK-014 (private network), TC-LNK-037 (rule destination SSRF-validated), TC-EXP-005 (experiment variant SSRF-validated), TC-WHK-003 (webhook private destination blocked), TC-WHK-013 (webhook update to internal URL blocked).
- Header/secret checks: TC-WHK-002 (webhook list does not expose secrets), TC-WHK-014 (API key secret returned once, metadata only afterwards), TC-WS-005 (member list exposes roles without secrets), TC-ADM-003 (admin user list hides password hashes), TC-RDR-016 (redirect responses not cacheable and leak no referrer), TC-ACC-030 (security headers present on API responses).

## 6. Non-functional design

- Performance: closed-loop virtual users hitting redirect and API read/write paths; measure p50/p95/p99, throughput, error rate; assert against NFR targets; capture raw JSON.
- Accessibility: inject axe-core into login, dashboard, links, analytics pages through CDP; record violations by impact; assert zero critical on sampled pages; keyboard tab-order spot checks.
- Compatibility: viewport screenshots at 375/768/1440 px; Chromium rendering via CDP; Firefox manual engine spot-check of the same pages (documented honestly if only manual).
- Reliability: worker SIGTERM during queued work; outbox SMTP failure retry; retention idempotence; health recovery.

## 7. Case register conventions

Each case row: `id, group, title, technique, type, priority, precondition, steps, expected, status, duration_ms, evidence, notes`.
Status is only set by actual execution (08 CSV is generated from the runner's recorded results). Cases that cannot be executed honestly are marked NOT EXECUTED/BLOCKED with the reason in 18.
