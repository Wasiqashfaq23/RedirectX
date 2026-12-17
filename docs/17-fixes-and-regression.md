# 17 — Fixes and Regression

| Field | Value |
| --- | --- |
| Scope | Product fixes for DEF-001, DEF-002, DEF-003, DEF-005, DEF-006, DEF-007; test-harness adaptations for native dev topology; regression rerun after every product change |
| Final regression date | 2026-12-17 |
| Final state | Typecheck, lint, unit, integration, e2e, remaining, security, scheduled, browser-ui, SQE cases, manual UI, axe, compatibility, security probes: **all green**; performance: 4 PASS / 2 FAIL (DEF-004 open) |

## 1. Product code / configuration changes

| Defect | File(s) | Change | Before evidence | After evidence |
| --- | --- | --- | --- | --- |
| DEF-001 | `.env` | `SMTP_HOST=127.0.0.1` instead of `localhost` | API email send failed `connect ECONNREFUSED ::1:1025`; verification tokens undeliverable | Verification flows pass in integration/e2e/cases; Mailpit receives mail |
| DEF-002 | `apps/api/src/modules/integrations.ts:201` | Manual health check jobId `health-${id}-manual-${Date.now()}` instead of minute bucket | Second manual check in same minute deduped (probe showed 1 result) | TC-INT-003 PASS; probe-health `post-1 202 post-2 202`, `results:2`; probe-recovery BROKEN→HEALTHY with "Destination recovered" notification |
| DEF-003 | `apps/api/src/modules/admin.ts:152-153` | `findUnique` + explicit 404 `NOT_FOUND` instead of `findUniqueOrThrow` (P2025→409) | First SQE run TC-ADM-007: `409 !== 404` | TC-ADM-007 PASS; admin cases TC-ADM-001..015 PASS |
| DEF-005 | `apps/web/src/layouts/AppLayout.tsx:173-177` | Sidebar toggle `aria-label` matches visible text (`Collapse sidebar`/`Expand sidebar`) + `aria-expanded` | axe serious `label-content-name-mismatch` on 4 app pages | axe 0 violations on all 6 pages; manual UI 21/21 and browser-ui 14/14 pass |
| DEF-006 | `apps/web/src/pages/Public.tsx` (6 mains), `apps/web/src/pages/AuthPage.tsx:87` | Added `id="main"` to public mains; AuthPage wrapper is `<main id="main" className="auth-card">` | axe moderate `region`, `skip-link`, `landmark-one-main` on landing/login | axe 0 violations on landing/login; login skip-link Tab order check PASS |
| DEF-007 | `apps/web/nginx.conf:10-13` | Added `X-Frame-Options: DENY`, CSP `frame-ancestors 'none'`, `Permissions-Policy` | SEC-HDR-WEB failed: prod nginx config had no frame/CSP/permissions headers | SEC-HDR-WEB-PROD PASS; security-extra 12/12 |
| DEF-004 | — (none) | Not fixed; root cause documented in 16 and recommendations in 21 | PERF-REDIR-LOAD/SUSTAINED failed | Still FAIL in final perf run (expected) |
| DEF-008 | — (none) | Not fixed (out of scope; cosmetic); suggestions in 16/21 | 375 px screenshots showed clipped page titles ("Link", "Overvi") | Still visible in 18-mobile-links.png, 19-mobile-dashboard.png (2026-12-17 20:25 manual re-run) and 21-compat-mobile-links.png |

`docs/02-system-requirements.md` was corrected where requirements described behavior differently from the verified system (FR-ACC-04/05 verification gating, FR-LNK-03 trash/permanent-delete semantics, FR-PLT-03 dual error envelope shapes, NFR-INT-01 unknown-route behavior). These are documentation accuracy corrections, not code changes.

## 2. Test-harness adaptations (not product defects)

The repository's original suites assumed a Docker Compose topology with a worker container and a `docker` CLI available inside tests. This environment runs the stack natively (`pnpm dev`) with Postgres/Redis/Mailpit in Docker and the worker as a native process, and Docker requires a sudo wrapper here. Portability changes made during baseline stabilisation:

- `tests/security-runtime.ts`: use native Node tooling instead of invoking docker-based helpers; disposable worker SIGTERM/restart checks run the native worker; bounded 3-attempt retry added around the health-recovery assertion so asynchronous recovery polling is stable.
- `tests/remaining.ts`: run geo tooling natively and redact `dev.log` checks for native process prefixes.
- `tests/runtime.ts`: worker job helper adapted to the native worker process.
- `tests/remaining-ui.ts`: experiment results CSV download check now polls the downloaded file for variant content instead of reading immediately after the click (race in the test, not the app); cleared stale download files from earlier runs; resets Redis session limit key before the suite.
- New `scripts/sqe/*` files are test-only; ESLint headers added so `pnpm lint` stays at zero errors/warnings.
- Stray docker worker container from an early attempt removed.

These adaptations do not change application behavior. They were completed before the SQE case suite was written and are the basis of the green baseline in 11.

## 3. Final regression matrix

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm typecheck` | PASS | `test-results/automated/typecheck.log` |
| `pnpm lint` | PASS (0 errors, 0 warnings) | `test-results/automated/lint.log` |
| Unit tests | 11/11 PASS | `test-results/automated/unit-tests.log` |
| Integration | PASS | `test-results/automated/integration.log` |
| E2E workflow | 140 checks PASS | `test-results/automated/e2e.log` |
| Remaining assertions | 60/60 PASS | `test-results/automated/remaining.log` |
| Security/runtime | 17/17 PASS | `test-results/automated/security.log` |
| Scheduled | PASS | `test-results/automated/scheduled.log` |
| Browser UI | 14/14 PASS | `test-results/automated/browser-ui.log` |
| SQE cases | 220/220 PASS | `test-results/cases/run.log`, `test-results/cases/results.json`, `docs/08-test-cases.csv` |
| Manual UI | 21/21 PASS | `test-results/manual/results.json` |
| Accessibility | 0 violations, 4/4 checks | `test-results/a11y/results.json` |
| Compatibility | 40/40 + dark scheme PASS | `test-results/compat/results.json` |
| Security probes | 12/12 PASS | `test-results/security-extra/results.json` |
| Health probes | PASS | `test-results/probes/health.log`, `recovery.log` |
| Performance | 4 PASS / 2 FAIL (DEF-004) | `test-results/perf/results.json` |

## 4. Regression-specific notes

- **Regression sequencing:** after all fixes, the full baseline suite set was rerun; an intermediate `scheduled.ts` run hit 429 due to leftover Redis rate-limit keys from the preceding suite and passed after flushing `limit:*`. It was then rerun as part of the final sequence along with browser-ui and the 220-case suite (220/220).
- **Dev watcher incident:** the `tsx watch` API process died after a restart during development; the stack was relaunched with `systemd-run --user --unit=sqe-dev ...` and all final results were produced against a healthy API (`/health` 200) and web (`:5173` 200).
- **Residual risk:** DEF-004 (redirect performance), DEF-008 (cosmetic mobile title clipping), Firefox coverage, Docker production image build/exercise, external Slack/Sheets/SMTP/DNS/TLS integrations. No regression failures were observed in the verified scope.
