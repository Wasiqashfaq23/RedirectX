# 13 — Security Testing

| Field | Value |
| --- | --- |
| Approach | Black-box runtime security probes + executable security cases + existing runtime security suite + targeted code inspection (no third-party penetration test) |
| Suites | `tests/security-runtime.ts` **17/17 PASS**, SQE cases (71 Security-type cases + RBAC/negative), `scripts/sqe/security-extra.ts` **12/12 PASS**, `scripts/sqe/perf.ts` PERF-REDIR-LIMIT, manual UI session checks |
| Evidence | `test-results/automated/security.log`, `test-results/cases/results.json`, `test-results/security-extra/results.json`, `docs/evidence/screenshots/03-login-error.png` |
| Date | 2026-12-17 |

## 1. Extra security probe results

| Check | Title | Status | Observed detail (truncated) |
| --- | --- | --- | --- |
| SEC-HDR-API | API responses set CSP, nosniff, frame protection and referrer policy | PASS | {"status":"200","content-security-policy":"default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action ' |
| SEC-HDR-WEB-PROD | Production web nginx config sets nosniff, frame protection, CSP frame-ancestors, referrer and permissions policy | PASS | {"config":"apps/web/nginx.conf","runtimeWebDevObserved":{"status":"200","content-security-policy":null,"x-content-type-o |
| SEC-COOKIE-01 | Session cookie is HttpOnly + SameSite and CSRF cookie is script-readable | PASS | {"status":200,"sessionFlags":["Path=/","HttpOnly","SameSite=Lax"],"csrfFlags":["Path=/","SameSite=Lax"],"secureInDev":fa |
| SEC-CSRF-01 | State-changing request without X-CSRF-Token is rejected | PASS | {"status":403,"error":{"code":"CSRF","message":"Invalid request token","requestId":23069}} |
| SEC-ORIGIN-01 | Cross-origin state-changing request is rejected by origin guard | PASS | {"status":403,"error":{"code":"ORIGIN","message":"Requests must come from the configured application origin","requestId" |
| SEC-DEST-01 | Unsafe destination rejected: javascript:alert(1) | PASS | {"status":422,"error":{"code":"VALIDATION_ERROR","message":"Please check the submitted fields","issues":{"formErrors":[] |
| SEC-DEST-02 | Unsafe destination rejected: data:text/html,<script>alert | PASS | {"status":422,"error":{"code":"VALIDATION_ERROR","message":"Please check the submitted fields","issues":{"formErrors":[] |
| SEC-DEST-03 | Unsafe destination rejected: //evil.example/path | PASS | {"status":422,"error":{"code":"VALIDATION_ERROR","message":"Please check the submitted fields","issues":{"formErrors":[] |
| SEC-DEST-04 | Unsafe destination rejected: file:///etc/passwd | PASS | {"status":422,"error":{"code":"VALIDATION_ERROR","message":"Please check the submitted fields","issues":{"formErrors":[] |
| SEC-KEY-01 | API key secret is returned only at creation and never listed afterwards | PASS | {"createStatus":201,"createFields":["id","secret"],"listFields":["id","name","description","prefix","scopes","expiresAt" |
| SEC-XSS-01 | Link title containing HTML/JS is rendered as inert text in the links UI | PASS | {"createStatus":201,"executed":false,"injectedImgs":0,"textHasLiteral":true} |
| SEC-ERR-01 | Error responses omit stack traces, SQL and secret material | PASS | {"status":404,"body":{"error":{"code":"NOT_FOUND","message":"Link not found","requestId":23093}}} |

Key observations from the probes:
- **API headers:** helmet adds CSP, `X-Content-Type-Options: nosniff`, frame protection (`X-Frame-Options`/CSP `frame-ancestors`), referrer policy on API responses (SEC-HDR-API). `Strict-Transport-Security` is not sent by the local HTTP dev server; production TLS termination must add HSTS.
- **Web headers (DEF-007 fixed):** the Vite dev server on `:5173` adds no security headers (expected for a dev server, recorded in the JSON), while the production `apps/web/nginx.conf` was missing clickjacking/CSP/permissions headers. It now sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. The production nginx image was not rebuilt in this run (see 09 gap).
- **Cookies (SEC-COOKIE-01):** `sl_session` is `HttpOnly; SameSite=Lax; Path=/` and `sl_csrf` is readable by JS with `SameSite=Lax`; `Secure` is omitted only because `NODE_ENV` is not production locally (flag is conditional in code).
- **CSRF/origin (SEC-CSRF-01, SEC-ORIGIN-01):** authenticated POST without `X-CSRF-Token` → 403 `CSRF`; POST with foreign `Origin` → rejected by origin guard even with a valid token.
- **Open redirect / destination schemes (SEC-DEST-01..04):** `javascript:`, `data:`, protocol-relative `//evil.example`, and `file:` destinations rejected with 422 validation errors.
- **API key secrecy (SEC-KEY-01):** key secret appears only in the creation response; list responses expose metadata without `secret`/`secretHash`.
- **Stored XSS (SEC-XSS-01):** link title `<img src=x onerror="window.__sqeXss=1">SQE XSS` renders as literal text in the links UI; no element injected, no handler executed (`window.__sqeXss` undefined).
- **Error envelope (SEC-ERR-01):** 404 for unknown link returns only code/message/requestId; no Prisma, SQL, stack, or hash fields.

## 2. OWASP Top 10 (2021) mapping

| Category | Controls verified | Evidence | Result |
| --- | --- | --- | --- |
| A01 Broken Access Control | Workspace scoping on links, rules, experiments, QR, campaigns, folders, tags, reports, api-keys, webhooks, health history; role gates (OWNER/ADMIN/EDITOR/VIEWER); platform-admin separation; API-key scope and workspace header checks | TC-WS-007..013, 019, 025, 026, 028, 029; TC-LNK-021; TC-ANL-011, 019; TC-WHK-011, 012, 016, 023, 025; TC-ADM-002; remaining #31..48; security suite | PASS |
| A02 Cryptographic Failures | Argon2id password hashing; opaque session/CSRF/API/webhook secrets stored hashed; HttpOnly cookies; password reset single-use tokens; TOTP + recovery codes | TC-ACC-022, TC-ACC-025; SEC-COOKIE-01, SEC-KEY-01; TC-WHK-001/002/014; code inspection of `lib/core.ts` | PASS (local HTTP; HSTS/TLS at deployment) |
| A03 Injection | Destination scheme/SSRF validation incl. DNS-resolved private ranges; webhook URL SSRF refusal on create/update; rule/experiment destination validation; React escaping (stored XSS probe); Prisma parameterised queries; CSV/HTML escaping in exports and redirect pages | TC-LNK-009..014, 037; TC-EXP-005; TC-WHK-003, 013; SEC-XSS-01, SEC-DEST-01..04; remaining #16..20; code inspection | PASS |
| A04 Insecure Design | Explicit trash vs permanent delete confirmation; approval workflow; click caps enforced under row lock; rate limits; registration toggle; destructive confirmations | TC-WS-004, TC-LNK-018, 033/034; TC-RDR-006/007; PERF-REDIR-LIMIT; security #17 | PASS with note: redirect row lock causes DEF-004 performance gap |
| A05 Security Misconfiguration | Helmet on API; origin guard; CSP/frame/permissions headers on web nginx (DEF-007 fix); minimal error messages; `/docs` intentionally drops CSP for Swagger UI only | SEC-HDR-API, SEC-HDR-WEB-PROD, SEC-ERR-01; `apps/api/src/index.ts` | PASS after DEF-007; Swagger CSP exception is an accepted residual risk |
| A06 Vulnerable and Outdated Components | — | No dependency audit (`pnpm audit`) or image scan executed in this run | NOT EXECUTED |
| A07 Identification and Authentication Failures | Generic 401 for unknown email vs wrong password; auth rate limiter; TOTP enable/login/recovery/disable; logout-all/session revocation; email-change re-verification; unverified accounts blocked from link management with 403 `EMAIL_UNVERIFIED` | TC-ACC-010..012, 014..017, 022, 024; security #17; `middleware/auth.ts` `verified` | PASS |
| A08 Software and Data Integrity Failures | Webhook HMAC-SHA256 exact-body signing and retries; CSV import/export validation; experiment variant weights/integrity; link revisions on updates | TC-LNK-017, 028, 029; TC-EXP-001/002; TC-WHK-002, 008; remaining #57..59; baseline security signature checks | PASS |
| A09 Security Logging and Monitoring Failures | Structured pino logs with secret redaction (cookie, authorization, csrf, set-cookie, shared tokens); audit logs for admin actions; LOGIN/LOGIN_FAILED security events; health/abuse notifications | remaining #60; TC-ADM-009, TC-ADM-010, TC-ACC-011; security #10..13 | PASS |
| A10 Server-Side Request Forgery (SSRF) | Loopback, localhost, cloud-metadata, private-network and non-HTTP schemes rejected for link destinations, rules, experiments, webhooks; DNS-resolved checks | TC-LNK-011..014, 037; TC-EXP-005; TC-WHK-003, 013; SEC-DEST-01..04; existing integration SSRF checks | PASS |

## 3. Security observations (not raised as defects, or documented as risk)

1. **Envelope nuance:** runtime errors carry `requestId`; Zod validation failures (422) return `issues` with `formErrors`/`fieldErrors` but no `requestId` (SEC-ERR-01 / TC-PLT-010). Requirement FR-PLT-03 in `docs/02` was corrected to describe both shapes. Recommendation: include `requestId` on validation errors too for log correlation.
2. **Unauthenticated unknown API routes:** `/api/v1/does-not-exist` without credentials returns 401 `UNAUTHENTICATED` (router-level auth runs before the 404 handler); authenticated callers with a workspace header receive 404 `NOT_FOUND` with `requestId` (TC-PLT-004). No data leak; differs from naive 404-everywhere expectations and is documented in NFR-INT-01.
3. **Redirect anti-abuse limit** is 120 req/min/IP and therefore caps single-IP throughput at ~2 rps; behind a reverse proxy/CDN, `TRUST_PROXY_HOPS` must be configured so real client IPs are seen, otherwise legitimate users behind NAT share the quota. This interacts with DEF-004.
4. **Swagger UI CSP exception:** `/docs` explicitly removes CSP because Swagger UI needs inline assets; docs are served without authentication (OpenAPI is public by design). Low risk, noted.
5. **CSRF token delivery:** the CSRF cookie is intentionally script-readable for double-submit; origin guard plus SameSite=Lax and header check were verified.
6. **Registration enumeration:** forgot-password for unknown email does not enumerate accounts (TC-ACC-018); duplicate registration returns a conflict — the API message is generic ("This value is already in use" / conflict style).
