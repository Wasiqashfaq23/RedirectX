# 18 — Metrics and Measurements

All figures below are computed from artifacts produced in this workspace: `docs/08-test-cases.csv`, `test-results/cases/results.json`, `test-results/automated/*.log`, `test-results/manual/results.json`, `test-results/perf/results.json`, `test-results/a11y/results.json`, `test-results/compat/results.json`, `test-results/security-extra/results.json`, `docs/defects.csv`.

## 1. Requirements coverage

| Set | Total | Fully verified / met | Partial | Not met | Coverage |
| --- | --- | --- | --- | --- | --- |
| Functional requirements (`FR-*`, docs/02) | 66 | 65 | 1 (FR-WHK-06 external Slack/Sheets delivery not exercised) | 0 | **98.5% fully verified; 100% exercised** |
| Non-functional requirements (`NFR-*`, docs/02) | 15 | 11 | 2 (NFR-COMP-01 Firefox not executed; NFR-PORT-01 full Docker build not executed) | 2 (NFR-PERF-01, NFR-PERF-03 → DEF-004) | **73.3% met; 86.7% met-or-partial** |
| **All requirements** | **81** | **76 (93.8%)** | **3 (3.7%)** | **2 (2.5%)** | |

Requirement IDs traced in `docs/09-traceability-matrix.md`. **Explicitly not tested:** health notification suppression on repeated same-state checks (no test asserts absence of duplicate notifications; see 09 gap 7), Firefox, full Docker image build, dependency-vulnerability scan, screen-reader walkthrough, real mobile devices, and external Slack/Sheets delivery.

## 2. Executable SQE test cases (`docs/08-test-cases.csv`)

| Metric | Value |
| --- | --- |
| Cases designed & executed | **220** |
| Passed / Failed / Blocked / Not executed | **220 / 0 / 0 / 0** |
| Pass rate (of executed) | **100%** |
| Sum of recorded case durations | 51,774 ms (mean 235 ms; includes API round trips against the real API) |
| By group | ACC 31, WS 30, LNK 42, RDR 20, ANL 21, EXP 8, CMP 6, WHK 25, INT 10, ADM 15, PLT 12 |
| By type | Functional 101 (45.9%), Security 71 (32.3%), Negative 48 (21.8%) |
| By priority | P0 62 (28.2%), P1 157 (71.4%), P2 1 (0.5%) |

## 3. Broader test execution totals (final regression)

| Activity | Checks / cases | Result |
| --- | --- | --- |
| Unit tests | 11 | 11 pass |
| Integration script | scenario suite | pass |
| E2E API workflow | 140 named checks | 140 pass |
| Remaining workflows | 60 assertions | 60 pass |
| Security/runtime suite | 17 assertions | 17 pass |
| Scheduled sweeps | sweeps + scheduled report email | pass |
| Browser UI | 14 assertions | 14 pass |
| SQE API/domain cases | 220 | 220 pass |
| Manual UI walkthrough | 21 | 21 pass |
| Accessibility (axe) | 6 pages + 4 checks | 0 violations; 4/4 checks |
| Compatibility viewport checks | 40 | 40 pass (Chrome); dark scheme pass |
| Security extra probes | 12 | 12 pass |
| Performance scenarios | 6 | 4 pass, 2 fail (DEF-004) |
| Typecheck / Lint | 2 commands | both exit 0 |

Total credited assertions/cases in this run (excluding typecheck/lint and performance where 2 are failing): 11 + (integration scenario) + 140 + 60 + 17 + 14 + 220 + 21 + (axe passes/violations) + 40 + 12 — reported as per-suite counts rather than a single blended number because the scripts assert different granularity.

## 4. Defect metrics (`docs/defects.csv`)

| Metric | Value |
| --- | --- |
| Total defects logged | **8** |
| Fixed / Open | **6 (75.0%) / 2 (25.0%, DEF-004 and DEF-008)** |
| By severity | High 3 (DEF-001, DEF-004, DEF-005); Medium 3 (DEF-002, DEF-006, DEF-007); Low 2 (DEF-003, DEF-008) |
| By type | Compatibility/Configuration 1 (DEF-001); Functional/API 2 (DEF-002, DEF-003); Accessibility 2 (DEF-005, DEF-006); Performance 1 (DEF-004); Security configuration 1 (DEF-007); UI/Usability 1 (DEF-008) |
| Found by activity | Baseline suites/probes 2 (DEF-001, DEF-002); SQE case suite 1 (DEF-003); Performance suite 1 (DEF-004); Accessibility suite 2 (DEF-005, DEF-006); Security probe 1 (DEF-007); Manual/compatibility screenshot review 1 (DEF-008) |
| Product code files touched by fixes | **6 files under `apps/`** (5 TypeScript sources: `apps/api/src/modules/integrations.ts`, `apps/api/src/modules/admin.ts`, `apps/web/src/layouts/AppLayout.tsx`, `apps/web/src/pages/AuthPage.tsx`, `apps/web/src/pages/Public.tsx`; 1 config: `apps/web/nginx.conf`), plus local `.env` (`SMTP_HOST`); `packages/` untouched |
| First SQE run triage | 23 FAIL → 1 product defect (DEF-003) + 22 test-oracle/API-shape issues corrected |

## 5. Performance measurements (local dev topology; see 12)

| Metric | Measured | Threshold | Verdict |
| --- | --- | --- | --- |
| Redirect sequential baseline p95 | 106.43 ms | informational | — |
| Redirect 50-concurrent p95 / p99 | 3,707.68 / 3,957.00 ms | ≤100 / ≤250 ms | **FAIL (DEF-004)** |
| Redirect sustained 60 s throughput | 30.9 rps | ≥100 rps | **FAIL (DEF-004)** |
| API read p95 (20 concurrent) | 286.62 ms | ≤300 ms | PASS |
| API create p95 (20 concurrent) | 401.54 ms | ≤500 ms | PASS |
| Redirect anti-abuse limit | 120 × 302 then 5 × 429 | 120/min/IP | PASS (by design) |

## 6. ISO/IEC 25010 quality assessment

| Characteristic | Assessment | Rating | Basis |
| --- | --- | --- | --- |
| Functional suitability | Complete for verified scope; 65/66 FR fully verified, 1 partial external integration | **Strong** | 220/220 cases, 140 e2e checks, 60 remaining assertions |
| Performance efficiency | API meets targets; redirect path misses latency and throughput targets | **Needs improvement** | DEF-004; 12 |
| Compatibility | Chromium responsive 375–1920 px + dark scheme; Firefox not executable here | **Adequate (partial evidence)** | 40/40 compat checks, 15 |
| Usability | Core flows work, confirmations present, clear errors, zero automated WCAG A/AA violations after fixes; minor open mobile header clipping (DEF-008) | **Strong with minor defect** | 21/21 manual, axe 0, DEF-005/006 fixed, DEF-008 open |
| Reliability | Worker restart, queued work, recovery notifications, retention idempotence, click caps all verified | **Strong** | security #14–16, remaining #55–59, scheduled, probe-recovery |
| Security | OWASP-aligned controls verified in black-box probes; clickjacking headers gap fixed (DEF-007); no pentest/dependency audit | **Strong with caveats** | security 17/17, extra 12/12, A06 not executed |
| Maintainability | Strict typecheck and lint clean; large executable case suite; test scripts convention-aligned | **Adequate–Strong** | typecheck/lint exit 0; 220 reused-case framework under `scripts/sqe` |
| Portability | Native dev topology works with env validation; full Docker image build not exercised; SMTP IPv6 config issue fixed | **Adequate** | DEF-001 fixed; DEF-007 config only; 09 gaps |
