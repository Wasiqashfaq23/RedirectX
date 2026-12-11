# Security model and release review

## Implemented controls

- Opaque random session tokens hashed in PostgreSQL, short and remembered lifetimes, HttpOnly/SameSite cookies, production Secure cookies, and server-side revocation.
- Synchronizer CSRF tokens checked against the session hash plus configured Origin validation. Restricted CORS and Helmet. Same-origin SPA/API deployment is required for browser CSRF cookie access.
- Argon2id password hashes; single-use hashed verification/reset tokens; AES-256-GCM encrypted TOTP seeds/webhook secrets; TOTP replay counters; hashed one-use recovery codes. Secrets appear only during necessary enrollment/generation.
- Membership lookup and minimum roles before workspace operations; resource lookups and foreign-resource validation scoped to the workspace. Platform administrators have a dedicated middleware chain. API keys cannot elevate to administrator permissions.
- PostgreSQL uniqueness for domains, aliases, memberships, event keys, and webhook delivery IDs. Row locks prevent one-time/click cap overspending. Approval-sensitive routing edits are held for review within their transaction.
- Outbound health/webhook/reputation requests allow only HTTP/S on standard ports, reject credentials/private/special addresses, inspect all DNS answers, pin a validated address, revalidate each redirect, bound response bytes and total time, and keep TLS certificate validation enabled. Webhook redirects are denied.
- JSON/body limits, URL/field validation, raster-only uploaded data URLs with magic checks, safe CSV encoding, React output encoding, visitor HTML escaping, and parameterized database statements.
- Raw IP addresses are not persisted in analytics or session records. API request logging omits query strings, cookies, authorization and CSRF headers; shared-report secrets are redacted from paths.

## Deployment requirements

Provide different cryptographically random ENCRYPTION_KEY and VISITOR_HASH_KEY values; retain the encryption key securely for recovery and plan rotation before production. Terminate TLS at a trusted ingress. Set NODE_ENV=production, HTTPS APP_ORIGIN, the exact trusted-proxy hop count, and an isolated redirect hostname. Prevent direct public access to PostgreSQL, Redis, worker endpoints, Mailpit, and internal API ports. Trust geographic headers only when ingress overwrites them.

Use SMTP credentials from secrets management. Configure domain ingress/TLS separately; DNS verification is proof of control, not certificate provisioning. Restrict system-level egress as defense in depth around the application SSRF checks. Keep `pnpm-lock.yaml` and security review current.

## Required verification before public deployment

Already run locally (see docs/VERIFICATION.md): migration drift check, type checking, lint, builds, authenticated workflow tests, cross-tenant and role tests, one-time-link concurrency, TOTP/recovery-code replay, CSRF, SSRF private/metadata/IPv4-mapped-IPv6 blocking, webhook signing and bounded retries, shared-report access, and a responsive browser review.

Still required before public deployment: an independent security review and penetration test, approval-race and retention-recovery tests, CORS checks against your real origins, a screen-reader accessibility audit, load testing, and dependency vulnerability scanning (`pnpm audit`).

Authentication limits: credential endpoints (register, login, verification, password reset) share the platform-configurable auth limit per IP; 2FA management has a separate per-IP limit. The management API is limited per browser session, with a looser per-IP ceiling so forged cookies cannot bypass it, and API keys have per-key rate limits and daily quotas.

SMTP is at-least-once: a worker crash after SMTP accepts an email but before database acknowledgement can produce a duplicate. Message IDs and durable outbox records aid deduplication but do not promise exactly-once mail. The same principle applies to external webhook consumers, which must deduplicate event IDs.

Review privacy/terms templates, data processing vendors, audit/backup retention, account deletion expectations, disaster recovery, and monitoring before exposing the deployment publicly.
