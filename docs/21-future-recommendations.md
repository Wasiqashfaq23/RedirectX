# 21 — Future Recommendations

Prioritised follow-ups from this SQE engagement (none were implemented unless already noted in 17).

## P1 — Address the open performance defect (DEF-004)

1. **Remove per-click serialisation on the hot path.** In `apps/api/src/services/redirect.ts`, clicks currently take `SELECT ... FOR UPDATE` on the Link row plus workspace/settings reads, counter update and `ClickEvent` insert in one transaction. Options: queue click accounting through Redis/streams and batch-flush; use an atomic Redis counter for uncapped links and fall back to a short lock only when `maxClicks`/`oneTime` are set; cache link resolution and workspace restrictions.
2. **Re-benchmark in a production-like topology.** Build the API (`pnpm --filter @scalelink/api build` / run compiled `dist`), separate the load generator from the server, use production Postgres settings, and re-run `scripts/sqe/perf.ts` (thresholds are already encoded: p95 ≤100 ms, p99 ≤250 ms at 50 concurrent, ≥100 rps for 60 s, <1% errors).
3. **Deployment-aware rate limiting.** The redirect anti-abuse bucket is 120/min/IP. Document/configure `TRUST_PROXY_HOPS` for reverse proxies/CDNs so real client IPs are enforced per client (and consider raising the redirect bucket or tiering it by link/workspace).

## P2 — Close verification and consistency gaps

4. **Firefox/Gecko coverage.** Playwright and Selenium WebDriver now exist for Chromium runs, so install a Firefox binary and add Playwright Firefox/WebDriver execution in CI for the viewport/dark-mode/open-redirect UI checks (NFR-COMP-01).
5. **Exercise the production Docker images.** Build `apps/web` (nginx) and `apps/api` images, run the stack via `docker compose`, and verify DEF-007 headers plus SPA routing, `/assets/` caching and API proxying in the containerized topology (NFR-PORT-01).
6. **Error envelope consistency.** Include `requestId` in the Zod 422 validation response alongside `issues` so every error envelope is correlatable; update `docs/api`/OpenAPI accordingly and add an assertion in TC-PLT-010-style tests.
7. **Method-not-allowed semantics.** Consider adding explicit 405 handling (with `Allow` header) for known paths with unsupported methods; currently Express falls through to the unknown-route handler.
8. **Unauthenticated unknown API route behavior.** `/api/v1/<unknown>` without credentials returns 401 before reaching the 404 handler because of router-level auth; this is defensible, but document it in the public API guide if kept.

## P3 — Broaden assurance

9. **Dependency and image scanning (OWASP A06).** Add `pnpm audit`/OSV scanner and container image scanning to CI; record results with the SQE artifacts.
10. **External integration tests in a staging environment.** Verify real SMTP/TLS/HSTS, DNS verification flow, Slack/Sheets destinations, and Mailpit-free email delivery; keep synthetic local tests for the default suite.
11. **Manual accessibility audit.** Complement axe with screen-reader (NVDA/VoiceOver), keyboard-only end-to-end flow, 200%/400% zoom, reduced motion and dark-mode contrast checks; add axe run in dark scheme.
12. **Expand security testing.** Add automated webhook HMAC tamper tests and CSV-formula injection assertions to the repeatable suite if not already covered in baseline checks; consider a third-party penetration test before public launch.
13. **Fix DEF-008 (mobile header title clipping).** At 375 px the top-bar page title is clipped ("Link"/"Overvi"); add ellipsis/truncation or collapse secondary header controls, then re-capture the 375 px screenshots (UI-018/UI-019 and COMPAT mobile) and keep the no-horizontal-overflow assertions.
14. **Test-maintainability.** Fold `scripts/sqe/run.ts` into CI alongside the baseline suites, keep the test-oracle rules documented (e.g., 207 multi-status for bulk/import, trash→permanent delete, trash/permanent delete requires `confirmation: "DELETE"`), and keep Redis `limit:*` flushing isolated per suite so rate-limit tests don't bleed into functional runs.
