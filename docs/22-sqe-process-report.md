# 22 — SQE Process Report

## 1. Process followed

| Phase | Activities | Outputs |
| --- | --- | --- |
| 1. Audit & planning | Repository walkthrough, stack discovery (pnpm monorepo, Prisma/Postgres, Redis, Mailpit, native worker, CDP test harness), baseline suite execution and native-topology stabilisation | `docs/00-repository-audit.md`, green baseline logs in `test-results/automated/` |
| 2. Requirements & quality model | Derived 66 FR + 15 NFR with IDs and thresholds; ISO/IEC 25010 mapping; risk register; test strategy, plan, design techniques | `docs/01`–`07` (written 2026-12-16) |
| 3. Test design & execution (functional/domain) | Designed 220 cases across 11 groups with IDs `TC-<GROUP>-<nnn>`; built reusable runner/library (`scripts/sqe/lib.ts`, `run.ts`, `cases/*.ts`); executed, triaged 23 failures (1 product defect + 22 oracle/shape fixes), reran 220/220; regenerated CSV register | `docs/08-test-cases.csv`, `test-results/cases/*` |
| 4. Manual UI verification | 21 checkpoints driving real UI forms through headless Chrome; captured 20 screenshots | `docs/10`, `docs/evidence/screenshots/01–20` |
| 5. Non-functional testing | Performance harness (6 scenarios, rotating loopback source IPs to bypass per-IP anti-abuse quota for measurement while separately testing the quota); axe-core 4.14.1 accessibility; 5-viewport + dark-mode compatibility; 12 security probes; health/recovery probes | `scripts/sqe/{perf,a11y,compat,security-extra,probe-health,probe-recovery}.ts`, `test-results/{perf,a11y,compat,security-extra,probes}/*` |
| 6. Defect management & fixes | Logged DEF-001..007; fixed six (code/config), documented DEF-004 as open; full regression after fixes | `docs/defects.csv`, `docs/16`, `docs/17` |
| 7. Reporting & cleanup | Traceability matrix, automated execution summary, metrics, evidence index, conclusion, recommendations, this report, README index; restored PlatformSettings and removed temporary tooling | `docs/09`, `11`, `18`–`22`, README |
| 8. Additional free-tool verification | Added Playwright and Selenium WebDriver + Healenium on request; ran 220 SQE cases through Playwright, 21 UI checkpoints through Playwright and Selenium + Healenium, and a real Healenium healing proof | `playwright.config.ts`, `tests/playwright/`, `tests/selenium/`, `test-results/playwright/`, `test-results/selenium/` |

## 2. Deviations from the original plan / constraints handled

1. **Native dev topology instead of Docker Compose app containers.** The provided suites assumed a Docker worker container and docker CLI inside tests. Suites were adapted (see 17 §2) and the app ran via `pnpm dev`; Postgres/Redis/Mailpit ran in containers. Docker commands in this shell required a sudo-askpass wrapper (`/tmp/opencode`), removed at cleanup.
2. **Rate limits during bulk suites.** PlatformSettings were temporarily raised (auth 200 / api 10000 / creation 10000) so the 220-case suite wouldn't hit anti-abuse buckets; restored to defaults (auth 10 / api 120 / creation 60) at cleanup. Leftover Redis `limit:*` keys caused one scheduled-suite 429, resolved by flushing keys between suites.
3. **Redirect performance measurement vs anti-abuse limiter.** The redirect service enforces 120 req/min/IP, which makes single-IP load testing impossible. Load tests rotated 127.x.y.z source addresses while PERF-REDIR-LIMIT explicitly verifies the quota. Results are still labelled as local dev topology, and DEF-004 remains open pending a production-like benchmark.
4. **Firefox unavailable.** NFR-COMP-01 Firefox clause could not be executed; documented as partial/NOT EXECUTED rather than silently omitted.
5. **axe-core acquisition.** Installed temporarily via `npm pack` into `/tmp/opencode` and injected over CDP instead of adding a project dependency; the script supports `AXE_PATH` for reuse.
6. **Unverified-login expectation.** The initial assumption (login must fail before email verification) conflicted with the implemented design (login allowed, sensitive actions gated with `EMAIL_UNVERIFIED`). The test was corrected to verify the real control boundary and `docs/02` was amended; no product change was made.
7. **First-run failures were mostly test issues.** 22/23 first-run failures were API-shape/oracle mistakes in the newly authored suite; each was inspected against running code/docs before adjusting expectations; only 1 was a product defect (DEF-003).
8. **Dev watcher incident.** `tsx watch` restarted after a code change and terminated the earlier transient unit; stack relaunched with `systemd-run --user --unit=sqe-dev ...`; all final evidence was gathered after health checks confirmed API/web availability.
9. **Additional tool verification added after initial report.** Playwright (`@playwright/test`) and Selenium WebDriver + Healenium (`selenium-webdriver`) were added as extra evidence. Playwright ran all 220 existing case definitions as tests (220/220) and the 21 UI checkpoints (21/21). Selenium + Healenium ran the same 21 UI checkpoints through its proxy (21/21) and healed a deliberately changed locator (`#heal-target` → `input#heal-target-moved`, score 0.9496). Healenium is UI-only, so the 220 API/database/worker cases were not claimed as Healenium runs. `scripts/sqe/lib.ts` `record()` was changed only to return the result; no product code changed. The Healenium services ran natively under `/tmp/opencode/healenium-bins` (ChromeDriver 155, backend 4.0.0, proxy 2.3.0, selector imitator, dedicated Postgres 17 on 55432) because Docker image pulls from available mirrors were too slow/unreliable; they are not required to read the evidence.

## 3. Process metrics

| Metric | Value |
| --- | --- |
| Requirements catalogued | 81 (66 FR, 15 NFR) |
| Executable SQE cases | 220 (220/220 PASS final) |
| Playwright runs | Cases 220/220 (42.0s); browser UI 21/21 (8.7s) |
| Selenium + Healenium runs | Browser UI 21/21 through proxy; healing proof score 0.9496 in 436 ms; 14 selectors, 3 reports, 1 successful healing |
| Existing suite checks in final regression | unit 11, e2e 140, remaining 60, security 17, browser-ui 14, integration pass, scheduled pass |
| Manual checkpoints / screenshots | 21 / 24 (20 manual + 4 compat) |
| Defects found / fixed / open | 8 / 6 / 2 (DEF-004 performance, DEF-008 cosmetic mobile header clipping) |
| Accessibility violations before → after | 9 (4 serious, 5 moderate) → 0 |
| Compatibility checks | 40/40 Chrome + dark scheme; Firefox not executed |
| Static gates | typecheck 0 errors, lint 0 errors/warnings |
| Requirement disposition | 76 met/verified, 3 partial, 2 not met (DEF-004) |

## 4. Cleanup record

- Temporary raise of PlatformSettings was reverted to defaults (authRateLimit=10, apiRateLimit=120, creationRateLimit=60) and verified via SQL; Redis `limit:*` keys flushed.
- Temporary tooling under `/tmp/opencode` (docker/askpass wrapper, axe-core extraction) was removed; the later-added Playwright/Selenium npm dependencies and tests remain in the repository, while the natively run Healenium stack remains under `/tmp/opencode/healenium-bins` (outside the submission, stoppable without affecting evidence).
- The dev stack (`sqe-dev` user unit) and Docker containers (Postgres/Redis/Mailpit) were left running so reviewers can reproduce commands; stop with `systemctl --user stop sqe-dev` and `docker compose down` if desired.
- Disposable test workspaces/users created by suites were cleaned up by each script's teardown (`DELETE /account` with confirmation); failure/suspension test users (e.g., `sqe-suspend-*`) that could not be deleted while suspended were restored by their cases where applicable; test data is synthetic (`@example.test`).
