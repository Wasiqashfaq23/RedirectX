# 11 — Automated Test Execution

| Field | Value |
| --- | --- |
| Execution date | 2026-12-17 |
| Topology | Native dev processes (`pnpm dev`) via systemd user unit `sqe-dev`; PostgreSQL 17, Redis 7.4, Mailpit in Docker containers; API `:4000`, web `:5173` |
| Platform rate limits during bulk runs | Temporarily raised through PlatformSettings to `authRateLimit=200`, `apiRateLimit=10000`, `creationRateLimit=10000` to let 220-case suites run; restored to defaults `10/120/60` during final cleanup (recorded in 22) |
| All logs | `test-results/automated/*.log`, `test-results/cases/run.log`, results JSON next to each log |

## 1. Final regression execution (after all fixes)

| Suite | Command | Result | Evidence |
| --- | --- | --- | --- |
| TypeScript check | `pnpm typecheck` | PASS (exit 0) | `test-results/automated/typecheck.log` |
| ESLint | `pnpm lint` | PASS (exit 0, 0 errors, 0 warnings) | `test-results/automated/lint.log` |
| Unit tests (`node:test`) | `pnpm test` | **11/11 PASS** | `test-results/automated/unit-tests.log` |
| Integration | `ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/integration.ts` | PASS (registration, verification, sessions, workspace isolation, concurrency, validation, CSRF, conversions, analytics, approval) | `test-results/automated/integration.log` |
| E2E API workflow | `... tests/e2e.ts` | PASS — **140 checks** | `test-results/automated/e2e.log` |
| Remaining workflows | `... tests/remaining.ts` | PASS — **60/60 assertions** | `test-results/automated/remaining.log` |
| Security/runtime | `... tests/security-runtime.ts` | PASS — **17/17 assertions** | `test-results/automated/security.log` |
| Scheduled/worker sweeps | `... tests/scheduled.ts` | PASS ("scheduled checks passed") | `test-results/automated/scheduled.log` |
| Browser UI (Chromium CDP) | `... tests/remaining-ui.ts` | PASS — **14/14 assertions** | `test-results/automated/browser-ui.log` |
| SQE executable case suite | `... scripts/sqe/run.ts` (also `pnpm test:cases`) | PASS — **220/220** | `test-results/cases/run.log`, `results.json`, `docs/08-test-cases.csv` |
| Manual UI | `... scripts/sqe/manual-ui.ts` | PASS — **21/21** (final re-run 2026-12-17 20:25) | `test-results/manual/results.json`, 20 screenshots |
| Accessibility (axe-core) | `... scripts/sqe/a11y.ts` | PASS — 0 violations on 6 pages; 4/4 checks | `test-results/a11y/results.json` |
| Compatibility | `... scripts/sqe/compat.ts` | PASS — 40/40 viewport checks + dark scheme | `test-results/compat/results.json` |
| Performance | `... scripts/sqe/perf.ts` | 4 PASS / 2 FAIL (DEF-004 open) | `test-results/perf/results.json` |
| Security probes | `... scripts/sqe/security-extra.ts` | PASS — 12/12 | `test-results/security-extra/results.json` |
| Health probes | `... scripts/sqe/probe-health.ts`, `probe-recovery.ts` | PASS | `test-results/probes/health.log`, `recovery.log` |

Notes:
- `test:integration`, `test:e2e`, etc. in `package.json` do not add `--env-file=.env`; in this workspace they were invoked with the env file and `ALLOW_INTEGRATION_TESTS=1` as shown above (same flags the scripts themselves require).
- Redis `limit:*` keys were flushed between suites where anti-abuse counters from a preceding suite caused a 429 (observed once for `scheduled.ts`, which then passed cleanly; documented in 17 as a harness consideration, not a product defect).
- Typecheck/Lint were re-run after adding ESLint headers to the new `scripts/sqe/*` files so repository lint remains clean.

## 2. SQE case suite breakdown (docs/08-test-cases.csv)

| Dimension | Distribution |
| --- | --- |
| Total cases executed | 220 |
| Status | PASS 220 (100%), FAIL 0, BLOCKED 0, NOT EXECUTED 0 |
| Groups | ACC 31, WS 30, LNK 42, RDR 20, ANL 21, EXP 8, CMP 6, WHK 25, INT 10, ADM 15, PLT 12 |
| Test types | Functional 101, Security 71, Negative 48 |
| Priority | P0 62, P1 157, P2 1 |
| Sum of test durations | 51,774 ms (~51.8 s of case bodies; wall clock longer due to seeding) |

Case design techniques recorded per row: boundary value analysis, equivalence partitioning, decision tables, state transition, use case, negative testing, security checklist, regression (TC-INT-003).

## 3. Defect-discovery execution history

1. **Baseline suites (before changes):** unit, integration, e2e, remaining, security, scheduled, browser-ui executed against native topology after adapting Docker-dependent helpers. Findings: DEF-001 (SMTP IPv6 refused, fixed), DEF-002 (manual health-check deduped, fixed in `apps/api/src/modules/integrations.ts`). All baseline suites then passed.
2. **First SQE case run:** 220 executed → **197 PASS / 23 FAIL**.
   - Real product defect: TC-ADM-007 returned 409 instead of 404 for moderating a non-existent link → **DEF-003**, fixed in `apps/api/src/modules/admin.ts`.
   - 22 failures were test-oracle/API-shape mismatches in the new suite, corrected after inspecting the running API: unverified login design vs confident expectation (TC-ACC-010 rewritten to assert the real `EMAIL_UNVERIFIED` gate), TOTP helper base32 bug (TC-ACC-022), required workspace `slug` (TC-WS-001/004), membership list shape `membership.workspace` and `member.user.email` (TC-WS-003/014), trash-then-permanent-delete semantics and confirmation literal (TC-LNK-018, TC-WS-004), 207 multi-status responses (TC-LNK-020/029), tags must be tag IDs (TC-LNK-032), click-limit status 410 accepted (TC-RDR-006), analytics JSON attachment shape (TC-ANL-007), idempotent duplicate conversion returning the same record (TC-ANL-009), `X-Workspace-Id` required for API keys per `docs/API.md` (TC-WHK cases), missing HTTP method argument for admin calls (TC-ADM-006/007), numeric `requestId` (TC-PLT-004), missing workspace header via raw fetch (TC-PLT-008), validation errors use `issues` not `requestId`/`details` (TC-PLT-010), fixed literal alias colliding across runs (TC-LNK-002).
3. **Second SQE run:** 216 PASS / 4 FAIL → fixed workspace delete confirmation, random 3-character alias, PLT-004 numeric requestId, and DEF-003. One restart of the dev stack was needed after file-watcher exit during the run.
4. **Final SQE run:** **220/220 PASS**; then accessibility/compatibility/security/perf/manual suites were executed and two accessibility defects (DEF-005, DEF-006) plus one web security-header gap (DEF-007) were fixed and re-verified; full regression rerun above is green except the documented performance non-conformance (DEF-004 open).
