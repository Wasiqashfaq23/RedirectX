# 05 — Test Plan

## 1. Scope summary

Full functional, security and non-functional verification of ScaleLink in the reference local environment, per 01-scope and 02-requirements. Excluded: separate scaling/edge infrastructure, real email deliverability, real reputation providers, billing (non-existent), HA/backup operations.

## 2. Test items and features

| Group | Features |
| --- | --- |
| Accounts | registration, verification, login/lockout, sessions, password reset, email change, 2FA, preferences, export/deletion |
| Workspaces | CRUD, roles, invitations, members, settings, transfer/leave, custom domains + DNS verification |
| Links | CRUD, validation, lifecycle, scheduling/expiry/caps/gates, targeting rules, revisions, bulk/import/export, folders/tags/favorites, approvals, abuse |
| Redirect | resolution, 404/410, gates, preview, fallback, click recording, visitor cookie, unlock |
| QR | generation styles, logo, exports, bulk, duplication |
| Analytics | dashboard, timeseries, breakdowns, conversions, CSV, shared and scheduled reports, retention |
| Experiments / Campaigns | variant routing, weights, results, winner; campaign goals/progress, duplication |
| Webhooks / API keys | signing, retries, rotation, test, quota/usage; key lifecycle and auth |
| Integrations / Health | health checks (scheduled/manual), broken/recovered notifications, notification read state, digest dispatch |
| Admin / Platform | admin CRUD actions, moderation, platform settings, rate limits, origin/CSRF, headers, health, OpenAPI, audit/security logs |
| UI | dashboard and feature pages rendering and core interactions, accessibility, responsiveness |

## 3. Schedule (as executed)

| Phase | Activities | Output | Dates |
| --- | --- | --- | --- |
| P0 | Environment recovery, stack bring-up, env contract completion, admin provisioning | `00-repository-audit.md`, baseline logs | Dec 11–16 |
| P1 | Baseline automated suites (static, unit, integration, e2e, runtime, scheduled, security, browser) | `test-results/automated/*.log` | Dec 16–17 |
| P2 | Requirements, quality model, strategy, plan, risk, design | docs 01–07 | Dec 16 |
| P3 | Case register (≥200) + executable SQE suite (API + browser + worker) | `08-test-cases.csv`, `scripts/sqe/cases`, `test-results/cases/` | Dec 16–17 (final run 2026-12-17 19:37) |
| P4 | Manual UI execution with screenshots | `10-manual-test-execution.md`, `docs/evidence/screenshots/` | Dec 17 (final run 20:25) |
| P5 | Non-functional: performance, accessibility, compatibility | `12`, `14`, `15`, raw data in `test-results/` | Dec 17 |
| P6 | Security deep checks and evidence | `13-security-testing.md` | Dec 17 |
| P7 | Defects, fixes, regression | `16`, `17`, `docs/defects.csv`, `test-results/` | Dec 17 |
| P8 | Metrics, evidence index, conclusions, recommendations, process report, README | `18`–`22`, `README.md`, `docs/COVER.md` | Dec 17 |

## 4. Test environment

See 01 §5. Summary: API 4000, web 5173, redirects via `go.localhost`, Mailpit 8025, Postgres/Redis containers, native worker; `.env` prepared with local-mode values; admin provisioned.

## 5. Test data

- Automated suites generate users/workspaces per run (`sqe-*`/`*-final` labels) and delete created accounts where safe.
- The SQE case suite uses a dedicated account/workspace, plus additional users for role matrix and invitations; seeds one custom domain and links with distinct codes.
- Manual testing uses the same data set and leaves an evidence trail of the created entities.
- Sensitive values (passwords, API keys, webhook secrets) are stored only in local `.env`/runtime variables and are redacted from screenshots/reports.

## 6. Deliverables checklist

- [x] 00 repository audit
- [x] Baseline suite logs (unit/typecheck/lint/integration/e2e/remaining/scheduled/security/browser)
- [x] 01–07 design documents (written 2026-12-16)
- [x] 08 case register + execution results (CSV + runner) — 220/220, final run 2026-12-17
- [x] 09 traceability matrix
- [x] 10 manual test report — 21/21, screenshots in `docs/evidence/screenshots/`
- [x] 11 automated test report
- [x] 12 performance report
- [x] 13 security report
- [x] 14 accessibility report
- [x] 15 compatibility report
- [x] 16 defect report (+ CSV)
- [x] 17 fixes and regression
- [x] 18 metrics
- [x] 19 screenshots/evidence index
- [x] 20 conclusion
- [x] 21 recommendations
- [x] 22 SQE process summary
- [x] Updated README (project + verification instructions)
- [x] Cover page (`docs/COVER.md`)

## 7. Tools

- Node 26 + tsx, node:test for existing suites.
- Custom TypeScript harness for 200+ API cases; later added dev dependencies Playwright and selenium-webdriver for independent tool verification.
- Chrome DevTools Protocol driver (`tests/browser.ts`) for original UI and axe injection; later Playwright and Selenium + Healenium browser/UI runs (`tests/playwright/`, `tests/selenium/`).
- Custom Node load generator for performance.
- Docker/psql/redis-cli for state inspection; Mailpit REST for email assertions; curl for spot checks.

## 8. Communication and reporting

Single-author report; every claim links to a log, screenshot or regenerable command. Statuses use PASS/FAIL/BLOCKED/NOT APPLICABLE/NOT EXECUTED consistently. Deviations from planned execution are recorded in the affected document with reason.
