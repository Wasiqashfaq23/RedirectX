# 19 — Screenshots and Evidence Index

All evidence is stored inside the repository workspace; dates are 2026-12-17 unless noted (design docs 00–07 written 2026-12-16). Screenshots were captured with `Page.captureScreenshot` over CDP in headless Google Chrome against the running dev stack and are committed at `docs/evidence/screenshots/`. Screenshots 01–20 were re-captured by the 2026-12-17 20:25 local manual re-run (`scripts/sqe/manual-ui.ts`, `test-results/manual/run.log`); screenshots 21–24 are from the 09:44 compatibility run.

## 1. Screenshots (24 files)

| File (docs/evidence/screenshots/) | Description | Case reference | Notes |
| --- | --- | --- | --- |
| `01-public-landing.png` | Public landing page (desktop 1440×900) | UI-001 | Landing hero, public navigation, footer |
| `02-login-page.png` | Login page signed out | UI-002 | Email/password form, Sign in button, links |
| `03-login-error.png` | Login failure feedback | UI-003 | Inline alert "Invalid email or password" |
| `04-dashboard.png` | Dashboard immediately after UI login | UI-004 | Overview widgets for verified owner |
| `05-dashboard-reload.png` | Dashboard reload | UI-005 | No verification banner; workspace overview |
| `06-links-list.png` | Links page with seeded links | UI-006 | Summer/Winter links and password gate link in table |
| `07-links-after-create.png` | Link created through the Create link modal | UI-007 | New "UI Created Evidence" row listed |
| `08-links-search.png` | Links search filtered by "Summer" | UI-008 | Search box shows "Summer"; only SQE Summer Launch remains ("1 links") |
| `09-link-detail.png` | Link detail page | UI-009 | Destination, settings tabs, rules etc. |
| `10-analytics.png` | Analytics page | UI-010 | Analytics heading and chart panels |
| `11-settings.png` | Settings page | UI-011 | Personal profile form and Save control |
| `12-team.png` | Team page | UI-012 | Owner membership with OWNER role |
| `13-developers.png` | Developers page | UI-013 | API keys / webhook integration tools |
| `14-qr-codes.png` | QR codes page | UI-014 | QR generator UI |
| `15-unlock-gate.png` | Password-protected short link gate (this run /smJElJGC) | UI-015 | Standalone HTML password form at :4000/{code} |
| `16-public-404.png` | Unknown short code error page | UI-016 | Friendly error, no redirect |
| `17-app-404.png` | SPA unknown route | UI-017 | In-app Not Found page |
| `18-mobile-links.png` | Mobile 375×812 links page | UI-018 | Responsive layout, no horizontal overflow; title clipped to "Link" (DEF-008) |
| `19-mobile-dashboard.png` | Mobile 375×812 dashboard | UI-019 | Responsive overview, no overflow; title clipped to "Overvi" (DEF-008) |
| `20-admin.png` | Platform administration page (admin session) | UI-020 | Platform admin dashboard |
| `21-compat-mobile-links.png` | Compatibility screenshot: 375 px links | COMPAT-* | Boundary width evidence; title clipped to "Link" (DEF-008) |
| `22-compat-mobile-landing.png` | Compatibility screenshot: 375 px landing | COMPAT-* | Boundary width evidence |
| `23-compat-tablet-links.png` | Compatibility screenshot: 768 px links | COMPAT-* | Tablet width evidence |
| `24-compat-dark-dashboard.png` | Dark color scheme dashboard | COMPAT dark | prefers-color-scheme: dark applied |

## 2. Test results and logs

| Path | Contents |
| --- | --- |
| `docs/08-test-cases.csv` | 220 executable SQE cases: id, group, title, technique, type, priority, precondition, steps, expected, status, duration_ms, evidence, notes (regenerated from the final 220/220 run) |
| `docs/defects.csv` | 8 defects, 12 fields each (status, severity, root cause, fix, regression evidence) |
| `test-results/cases/results.json`, `test-results/cases/run.log` | Final SQE case run: 220 PASS / 0 FAIL |
| `test-results/playwright/case-results.json`, `cases-run.log` | Playwright runner executing all 220 SQE cases: 220/220 PASS in 42.0s |
| `test-results/playwright/ui-results.json`, `ui-run.log`, `results.json` | Playwright browser UI: 21/21 checkpoints; config reporter 1 expected / 0 unexpected; 20 screenshots in `test-results/playwright/screenshots/` |
| `test-results/selenium/healenium-ui-results.json`, `healenium-ui.log` | Selenium WebDriver through Healenium proxy: 21/21 checkpoints; 20 screenshots in `test-results/selenium/screenshots/` |
| `test-results/selenium/healenium-heal.*`, `healenium-db-proof.txt` | Real Healenium healing proof: failed `#heal-target` healed to `input#heal-target-moved` (score 0.9496, 436 ms); proxy log excerpt and database query result |
| `test-results/automated/typecheck.log`, `lint.log` | Exit 0 for both static checks |
| `test-results/automated/unit-tests.log` | Node test runner 11/11 pass |
| `test-results/automated/integration.log` | Integration scenario pass line |
| `test-results/automated/e2e.log` | 140 checks passed list |
| `test-results/automated/remaining.log` | 60/60 remaining assertions |
| `test-results/automated/security.log` | 17/17 security/runtime assertions |
| `test-results/automated/scheduled.log` | Scheduled sweeps + scheduled report email pass |
| `test-results/automated/browser-ui.log` | 14/14 browser assertions |
| `test-results/manual/results.json`, `run.log` | 21 manual UI cases from the final 2026-12-17 20:25 re-run: actual/expected/evidence paths; summary `{"PASS":21,"FAIL":0}` |
| `test-results/a11y/results.json`, `run.log` | axe-core 4.14.1 final: 0 violations on 6 pages, 4/4 checks |
| `test-results/compat/results.json`, `run.log` | Chrome agent string, 40 viewport rows, dark-scheme result, engine coverage |
| `test-results/perf/results.json`, `run.log` | 6 performance metrics with percentiles, status, status counts, environment |
| `test-results/security-extra/results.json`, `run.log` | 12 security probes with observed detail |
| `test-results/probes/health.log`, `recovery.log` | Manual health queueing (two 202s, two results) and BROKEN→HEALTHY recovery timeline with notifications |
| `scripts/sqe/*.ts` | Reproducible harness: runner (`run.ts`), case library (`lib.ts`), case groups (`cases/*.ts`), `manual-ui.ts`, `a11y.ts`, `compat.ts`, `perf.ts`, `security-extra.ts`, `probe-health.ts`, `probe-recovery.ts` |
| `playwright.config.ts`, `tests/playwright/*.ts` | Playwright config, 220-case runner spec and 21-checkpoint browser UI spec |
| `tests/selenium/*.ts` | Selenium + Healenium 21-checkpoint UI script and real healing proof script |

## 3. Reproduce

```
# stack: pnpm dev (native) with Postgres/Redis/Mailpit containers
pnpm typecheck && pnpm lint && pnpm test
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/integration.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/e2e.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/remaining.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/security-runtime.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/scheduled.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx tests/remaining-ui.ts
pnpm test:cases
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/manual-ui.ts
AXE_PATH=/path/to/axe.min.js ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/a11y.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/compat.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/perf.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/security-extra.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/probe-health.ts
ALLOW_INTEGRATION_TESTS=1 node --env-file=.env --import tsx scripts/sqe/probe-recovery.ts
ALLOW_INTEGRATION_TESTS=1 NODE_OPTIONS=--conditions=development node --env-file=.env node_modules/@playwright/test/cli.js test tests/playwright/cases.spec.ts
ALLOW_INTEGRATION_TESTS=1 NODE_OPTIONS=--conditions=development node --env-file=.env node_modules/@playwright/test/cli.js test tests/playwright/browser-ui.spec.ts
ALLOW_INTEGRATION_TESTS=1 NODE_OPTIONS=--conditions=development HEALENIUM_PROXY_URL=http://127.0.0.1:18085 node --env-file=.env --import tsx tests/selenium/healenium-ui.ts
node --import tsx tests/selenium/healenium-heal.ts
```

Note: the 220-case suite and bulk suites assume the temporarily raised PlatformSettings rate limits used during this engagement (auth 200 / api 10000 / creation 10000); with default limits (10/120/60) flush Redis `limit:*` keys and expect rate-limit 429s in high-volume suites unless limits are raised for the run.
