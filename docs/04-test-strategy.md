# 04 — Test Strategy

## 1. Objectives

1. Establish an evidence-based quality baseline of ScaleLink at commit `4cc0ebe` in the reference local environment.
2. Verify the in-scope functional requirements (02) and the ISO 25010 quality targets (03).
3. Detect, document and (where safely possible) fix defects, then prove the fix with a regression run.
4. Produce reproducible artifacts: commands, logs, screenshots and result tables.

## 2. Approach

Risk-based and layer-oriented. High-risk areas (redirect runtime, authorization, SSRF/egress, webhook signing, async workers) receive deep negative testing; low-risk cosmetic behaviour receives exploratory checks.

### 2.1 Test levels

| Level | Scope | Execution | Existing asset |
| --- | --- | --- | --- |
| L0 Static | Types, lint, schema/build sanity | `pnpm typecheck`, `pnpm lint` | repo scripts |
| L1 Unit | Pure helpers/validation/auth primitives | `pnpm test` (node:test via tsx) | `tests/unit` |
| L2 Integration (API+DB+Redis+SMTP-capture) | REST contract, persistence, auth flows, worker interplays | `pnpm test:integration` | `tests/integration.ts` |
| L3 End-to-end API | Feature journeys across modules with real sessions | `pnpm test:e2e` | `tests/e2e.ts` |
| L4 Browser E2E | Real Chrome against the SPA | original CDP suites; later Playwright and Selenium + Healenium | `tests/remaining-ui.ts`, `tests/browser.ts`, `tests/playwright/`, `tests/selenium/` |
| L4 Worker/runtime | Queues, schedules, retention, worker shutdown | `pnpm test:remaining`, `pnpm test:scheduled` | `tests/remaining.ts`, `tests/scheduled.ts` |
| L5 Security runtime | Authz, CSRF, SSRF, tenant isolation, signing, lockout | `pnpm test:security` | `tests/security-runtime.ts` |
| L6 SQE case suite | 200+ registered cases mapped to requirements | `scripts/sqe/cases`; Playwright runner later added | created for this report |
| L7 Non-functional | Load, accessibility, responsiveness, compatibility | `scripts/sqe/perf`, axe CDP, manual; Playwright/Selenium UI verification added | created for this report |

### 2.2 Test types

- Functional: equivalence partitioning, boundary values, decision tables, state transitions, use-case journeys.
- Negative/robustness: malformed JSON, wrong types, missing auth, expired tokens, quota/limit edges, duplicate aliases, reserved words.
- Security: RBAC matrix, IDOR/cross-tenant access, SSRF (loopback/private/metadata via direct and DNS), CSRF/origin, rate limits, webhook HMAC exactness, secret redaction.
- Reliability: worker SIGTERM with queued work, outbox retry, retention idempotence, health-check recovery, transient network handling.
- Performance: read/write API load, redirect load, queue drain observation.
- Accessibility/compatibility: axe-core critical checks, keyboard paths, viewport checks, Chromium/Firefox engine spot checks.
- Regression: full automated suite after each application change (DEF-002 fix; test-infra adaptations).

### 2.3 Manual vs automated split

- Manual: exploratory usability, visual layout/responsiveness, content/error message quality, email rendering in Mailpit, cross-browser spot checks, confirmation dialogues.
- Automated: everything repeatable with assertions — API cases, browser CDP flows, security probes, performance harness, axe.

## 3. Environment and data

- Local dev topology (01-introduction §5); Mailpit as inbox; test accounts on `example.test`.
- Each automated suite creates its own workspace/user and cleans up; databases assertions are scoped by workspace/link IDs, never by global counts.
- Seeded admin (`admin@example.test`) used only for admin-scope cases.
- Synthetic data only; no production data or real PII.

## 4. Entry / exit criteria

Entry:
- Stack healthy (`/health` ok), migrations applied, admin provisioned.
- Typecheck/lint/unit green.
- Rate-limit headroom configured for bulk suites (raised temporarily).

Exit (release-quality signal for this report):
- All suites executed at least once with recorded results; every failure triaged (defect, environment, or test defect).
- ≥ 95% of registered cases executed; exceptions documented with reason (BLOCKED/NOT APPLICABLE with justification).
- No open critical/high severity defect without documented status.

## 5. Defect management

1. Every deviation is captured in `16-defect-report.md` + `test-results/defects/defects.csv` with id, severity, environment, evidence, reproduction.
2. Fixes require a code change and a regression run of the affected and adjacent suites; the change is recorded in `17-fixes-and-regression.md` including the baseline failure.
3. Environment-caused deviations (e.g., Docker/native topology mismatch in test code) are recorded as test-infrastructure defects and fixed in test code, clearly separated from product defects.
4. Status vocabulary everywhere: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT EXECUTED.

## 6. Metrics

| Metric | Definition |
| --- | --- |
| Case execution rate | Executed / (registered − N/A) |
| Case pass rate | PASS / executed |
| Defect density | Defects / requirement group |
| Defect severity distribution | Counts by Critical/High/Medium/Low |
| Requirement coverage | Requirements with ≥1 passing case / in-scope requirements |
| Automated coverage | Cases automated / executable cases |
| Mean time to regress | Time to rerun affected suites after fix |

## 7. Roles and responsibilities

- Single engineer acting as test designer, executor, and reporter; code changes limited to fixes required for verified defects and test-infrastructure adaptations, each documented.
- Platform admin used as the human-in-the-loop for admin cases and visual checks.

## 8. Constraints and risks to the strategy

- Real external network used for destination health checks: flakiness mitigated with bounded retries and documented.
- Headless Chrome available; original suites used custom CDP helpers, and Playwright plus Selenium + Healenium were added later for independent browser/UI verification. Firefox was not tested (not installed).
- No time-travel/mocking framework for BullMQ schedules: suites manipulate DB state and use the real worker intervals.
