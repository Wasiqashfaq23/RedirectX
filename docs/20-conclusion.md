# 20 — Conclusion

## 1. What was evaluated

ScaleLink 2.0 (commit `4cc0ebe` plus the SQE fixes in 17) was evaluated end-to-end against 66 functional and 15 non-functional requirements derived in `docs/02`. The engagement covered repository audit (00), quality model (03), strategy/plan/risk/design (04–07), 220 executable black-box cases (08) traced in 09, 21 manual UI checkpoints with 24 screenshots (10, 19), the existing automated suites (11), performance (12), security (13), accessibility (14), compatibility (15), defect handling (16–17), and metrics (18).

## 2. Overall result

- **220/220** SQE executable cases pass; the final regression of the repository's own suites is fully green: typecheck and lint exit 0, unit 11/11, integration pass, E2E 140 checks, remaining 60/60, security 17/17, scheduled pass, browser UI 14/14, manual UI 21/21.
- **8 defects** were identified. Six were fixed and regression-verified: SMTP IPv6 delivery (DEF-001), manual health-check deduplication (DEF-002), admin moderation wrong status (DEF-003), sidebar toggle accessible-name mismatch (DEF-005), missing main landmarks/skip target on public and login pages (DEF-006), and missing clickjacking/CSP/permissions headers in the production web nginx config (DEF-007). Each fix has before/after evidence. Two remain open: DEF-004 (performance) and DEF-008 (minor mobile header title clipping at 375 px, cosmetic, product code not changed in this submission).
- **Accessibility:** axe-core 4.14.1 reports **0 violations** across landing, login, dashboard, links, analytics and settings after the fixes (previously 4 serious + 5 moderate).
- **Compatibility:** Chrome passes 40/40 viewport checks across 375–1920 px plus dark color scheme. Firefox could not be executed (no binary in environment).
- **Security:** 12/12 extra probes plus 17/17 runtime security assertions pass; OWASP Top 10 2021 categories A01–A05 and A07–A10 have direct evidence (A06 vulnerability scanning not executed). Stored XSS, CSRF/origin bypass, unsafe destination schemes and secret exposure checks all passed.
- **Open defect — DEF-004 (Performance, High):** the redirect hot path does not meet NFR-PERF-01 or NFR-PERF-03 in this environment: at 50 concurrent workers p95 was **3,707.68 ms** (target ≤100 ms) and sustained throughput was **30.9 rps** (target ≥100 rps), caused by the per-click `FOR UPDATE` transaction serialising redirects on a link. API read/create targets (NFR-PERF-02) passed (p95 286.62 ms / 401.54 ms). The fixed 120 req/min/IP anti-abuse limiter was separately verified (120 × 302 then 5 × 429).
- **Partial items:** FR-WHK-06 external Slack/Sheets delivery (local notification paths verified), NFR-COMP-01 Firefox clause, NFR-PORT-01 full Docker Compose build (native dev topology used; nginx config fixed but image not rebuilt). External DNS/TLS/SMTP delivery remains out of local scope. **Not tested:** suppression of health notifications when a repeated check does not change status (see 09 gap 7).

## 3. Release recommendation

- **For the evaluated local/dev scope:** functionally stable and well-tested; the six fixed defects are verified by full regression. No functional or security blockers remain in the verified scope; DEF-008 is a minor cosmetic issue and DEF-004 is the only high-severity open item.
- **Before claiming production readiness for high-traffic redirects:** address DEF-004 (architectural change to click accounting/persistence, production build, isolated load test) and verify the nginx image build plus Firefox/Gecko behavior. These are tracked in 21.
- Overall requirement disposition: **76/81 fully verified/met (93.8%), 3 partial (3.7%), 2 not met (2.5%, both DEF-004 performance targets)**. Evidence is reproducible through the scripts listed in 19.
