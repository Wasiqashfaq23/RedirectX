# 06 — Risk Analysis

Scoring: Likelihood (L) and Impact (I) 1–5; Score = L×I. Response: M=mitigate by testing, F=fix, A=avoid, C=communicate.

## 1. Product risks

| ID | Risk | L | I | Score | Response | Tests / evidence |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Redirect sends users to attacker-controlled or internal destination (open redirect/SSRF) | 3 | 5 | 15 | M | SSRF cases for create/update/import/experiment/webhook destinations; runtime redirect tests |
| R-02 | Authorization bypass: viewer/editor performs owner actions or accesses another workspace (IDOR) | 3 | 5 | 15 | M | RBAC matrix, cross-tenant ID probes, admin endpoints |
| R-03 | Access gates leak content prematurely (expired/click-capped/password links still redirect) | 2 | 5 | 10 | M | Gate decision-table cases at boundaries |
| R-04 | Rate-limit configuration ineffective, enabling brute force/abuse | 3 | 4 | 12 | M | Auth/API/creation/2FA limit cases; platform-settings effect |
| R-05 | Webhook signatures invalid or secrets leaked, breaking consumer trust | 2 | 4 | 8 | M | HMAC recomputation, rotation, redaction checks |
| R-06 | Async job loss on worker restart or SMTP outage | 3 | 4 | 12 | M | SIGTERM with queued work; outbox retry tests |
| R-07 | Click/conversion analytics inconsistent (double counting or lost events) | 3 | 3 | 9 | M | Event vs counter assertions, dedupe window, retention idempotence |
| R-08 | Health monitoring misses broken destinations or floods notifications | 2 | 3 | 6 | M | Manual/scheduled checks; transition notifications; dedupe fix (DEF-002) |
| R-09 | Data retention deletes too much/little | 2 | 4 | 8 | M | Boundary retention cases (old vs recent rows) |
| R-10 | 2FA recovery path broken (lock-out) | 2 | 4 | 8 | M | Enable/login/recovery-code/disable cases |
| R-11 | UI XSS via link titles/tags/aliases | 2 | 4 | 8 | M | Stored payload rendering in browser; escaping assertions |
| R-12 | CSRF on cookie-authenticated mutations | 2 | 5 | 10 | M | Origin/CSRF negative cases |
| R-13 | Import/export malformed CSV corrupts data | 2 | 3 | 6 | M | Import negative cases; export quoting |
| R-14 | Experiment weights/routing skew traffic incorrectly | 2 | 3 | 6 | M | Weight-sum validation; deterministic base-URL routing checks |
| R-15 | API key quota not enforced or key visible after creation | 2 | 4 | 8 | M | Key lifecycle + usage cases |

## 2. Project/environment risks

| ID | Risk | L | I | Score | Response | Handling |
| --- | --- | --- | --- | --- | --- | --- |
| E-01 | Docker daemon requires elevated access in current shell, blocking DB resets | 4 | 2 | 8 | M | sudo askpass wrapper + `docker` shim; document |
| E-02 | Native vs container worker mismatch breaks legacy test helpers | 4 | 2 | 8 | M/F | Adapt suites to native worker; remove stray containers |
| E-03 | External resolver/network stalls make health checks flaky | 3 | 2 | 6 | M | Bounded retries; record environmental nature |
| E-04 | Rate-limit windows interfere across consecutive suites | 3 | 1 | 3 | M | Redis limit flush between suites; temporary headroom settings |
| E-05 | Headless Chrome download race | 2 | 1 | 2 | F | Poll file content instead of single read |
| E-06 | Mailpit bound to 127.0.0.1 while `localhost` resolves ::1 | 2 | 2 | 4 | F | SMTP_HOST=127.0.0.1 (DEF-001) |
| E-07 | Time budget for 200+ case implementation | 3 | 3 | 9 | M | Parameterised case runner reusing one context |

## 3. Risk-based test prioritisation

P0 (must execute every run): R-01, R-02, R-03, R-04, R-06, R-12, R-08.
P1: R-05, R-07, R-09, R-10, R-15, R-11.
P2: R-13, R-14, UI cosmetic checks.

Cases in 08 carry `priority` corresponding to this mapping; the traceability matrix (09) shows the coverage of each risk.

## 4. Residual risks accepted for this report

- Real-edge/CDN redirect behaviour, volumetric DDoS, and provider-specific email deliverability are not verifiable locally; documented as out of scope.
- Cross-browser engine testing limited to Chromium automation + Firefox manual spot check.
- Production TLS/Caddy configuration not exercised.
