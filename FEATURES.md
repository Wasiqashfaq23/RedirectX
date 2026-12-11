# ScaleLink feature checklist

Status: `[x]` implemented and verified against the running stack (API + worker + PostgreSQL + Redis + Mailpit) by
`tests/e2e.ts`, `tests/integration.ts`, `tests/routing.test.ts`, or by driving the real UI in Chrome;
`[~]` implemented and reachable in UI/API but not exercised by an automated or browser check yet; `[ ]` missing.

Evidence legend: **E2E** = `pnpm test:e2e` (157 checks), **INT** = `pnpm test:integration`, **UNIT** = `pnpm test`,
**SCHED** = `pnpm test:scheduled`, **UI** = browser walk-through (desktop, mobile 390px, light and dark); **REM** = `pnpm test:remaining` (60 assertions), **BROWSER** = `pnpm test:browser` (14), **SEC** = `pnpm test:security` (14). See [verification closure map](docs/REMAINING_VERIFICATION.md).

## 1 Foundation

- [x] pnpm monorepo architecture (install, build, typecheck, lint all pass)
- [x] React TypeScript Vite Tailwind shadcn/ui foundation (UI)
- [x] Express TypeScript REST API and Zod validation (E2E: 422 on invalid input)
- [x] Prisma PostgreSQL schema foreign keys indexes constraints (migration applied; `migrate diff` reports no drift)
- [x] Redis rate limits and temporary state (E2E: 429 limits, link-password challenges)
- [x] BullMQ queues retry deduplication failure handling (E2E: email, click, health, webhook jobs processed; retries observed)
- [x] Graceful shutdown: worker exits cleanly on SIGTERM and resumes queued work after restart (SEC); sustained load remains outside this functional verification
- [x] Environment validation and secret redaction
- [x] Docker Compose infrastructure (postgres, redis, mailpit run with persistent volumes and health checks)
- [x] Application Docker images: `docker compose up --build` runs migrate → api → worker → web; all suites pass against it
- [x] Database migrations
- [x] Explicit development-only seed
- [x] Secure administrator provisioning (`pnpm admin:provision`, used by E2E)
- [x] Development and production scripts

## 2 Authentication

- [x] Registration and default personal workspace (E2E, UI)
- [x] Argon2id password hashing
- [x] Email/password login (E2E, UI)
- [x] Email verification through SMTP (E2E via Mailpit, UI)
- [x] Resend verification (SCHED)
- [x] Forgot password and time-limited single-use reset (E2E)
- [x] Remember me and session expiration
- [x] HttpOnly cookie sessions and CSRF (INT: request without CSRF token is rejected)
- [x] Logout all devices (SCHED); logout (UI)
- [x] List active sessions and revoke one; revoked session rejected (E2E)
- [x] TOTP enrollment and login challenge (E2E)
- [x] Hashed one-use recovery codes (E2E: second use rejected)
- [x] Protected frontend routes and backend authentication middleware
- [x] Authentication rate limits (credential endpoints; 2FA endpoints have their own limit)
- [x] New-login notifications (in-app and email observed)

## 3 Account

- [x] Profile picture upload
- [x] Update name (E2E)
- [x] Email change sends verification to the new address (E2E)
- [x] Change password (E2E)
- [x] Light, dark and system themes (UI)
- [x] Time zone and notification preferences (E2E)
- [x] Personal data export (E2E)
- [x] Confirmed account deletion with ownership safeguards (E2E/INT cleanup)

## 4 Workspaces

- [x] Personal and organization workspaces (E2E)
- [x] Create and delete workspace (E2E); [x] edit name/slug/logo/description
- [x] Workspace switcher (UI)
- [x] Email invitations and acceptance (E2E via Mailpit, UI invite dialog)
- [x] Revoke invitations (E2E); [x] decline, expiration sweep
- [x] Member listing, role changes, leave organization (E2E)
- [x] Transactional ownership transfer (E2E)
- [x] Workspace settings (E2E: approval policy)
- [x] Workspace resource isolation (E2E/INT: outsider gets 404)
- [x] Role permissions enforced server-side (E2E: viewer cannot create, editor cannot approve/purge/add domains, viewer cannot read audit log)

## 5 Dashboard

- [x] Real link counts by status, clicks, estimated visitors (UI with generated traffic)
- [x] Traffic trend, devices, browsers, OS, referrers, destinations, UTM fields, campaigns, QR scans (UI)
- [x] Recent links, top links, recent activity (UI)
- [x] Date-range selection and quick-create action (UI)
- [x] Click growth vs previous period: 2 previous and 1 current click yields -50% (REM)

## 6 Link creation

- [x] HTTP/HTTPS validation (INT: `javascript:` rejected), private/loopback/metadata destinations rejected (E2E)
- [x] Generated codes and custom aliases; reserved routes rejected (E2E)
- [x] Domain/alias uniqueness (INT: duplicate alias 409)
- [x] Title, folder, tags, UTM (E2E, UI form)
- [x] Activation/expiration (E2E: expired link 410)
- [x] Password protection (E2E: challenge, wrong password, unlock) and one-time links (INT: exactly 1 of 8 concurrent redirects succeeds)
- [x] Redirect rules and fallback (E2E)
- [x] Destination preview page and maximum click limit 302,302,410 (E2E); [x] campaign assignment from the link form

## 7 Link operations

- [x] Create, edit destination keeping code, duplicate (E2E, UI)
- [x] Copy and share short URLs (UI, link list and detail)
- [x] Soft delete, trash, permanent delete restricted to admins (E2E)
- [x] CSV bulk import with per-row errors (E2E)
- [x] Bulk archive and bulk folder/tag assignment (E2E)
- [x] CSV and JSON export (E2E)
- [x] Revision history (E2E)
- [x] Lifecycle transitions validated (UNIT), time-derived availability (UNIT, E2E)
- [x] Quarantine and restore to the pre-quarantine status (E2E)

## 8 Organization

- [x] Nested folders with cycle protection (E2E)
- [x] Colour-coded tags (E2E, UI)
- [x] Favorites (E2E); [x] pinned links, recently accessed sort
- [x] Search, tag, folder and status filters (E2E); [x] campaign/domain filters
- [x] Server pagination, sorting with direction (UI)
- [x] Grid view, bulk selection UI

## 9 Redirect

- [x] `GET /:code` isolated service with 302/404/410/429 (E2E/INT)
- [x] Approval, quarantine, workspace checks at request time (E2E)
- [x] Atomic click-limit and one-time claims (INT)
- [x] Rule and experiment destination selection (E2E)
- [x] Visitor pages for protected and unavailable links (E2E)
- [x] Durable click events processed asynchronously (E2E: analytics counts clicks)
- [x] Reusable contracts documented in docs/REDIRECT_CONTRACT.md

## 10 Rules

- [x] All condition fields, operators, AND/OR nesting (UNIT, E2E)
- [x] Deterministic priority (UNIT)
- [x] Unknown attributes never match (UNIT)
- [x] Visitor simulation (E2E, UI)
- [x] Visual rule builder with move up/down, duplicate, enable/disable (UI)
- [x] Drag-and-drop reordering, conflict warnings (BROWSER), and named rule analytics breakdown (REM)

## 11 Experiments

- [x] Variants with weights that must total 100 (E2E, UNIT)
- [x] Start experiment and weighted redirect (E2E)
- [x] Results endpoint (E2E)
- [x] Pause, stop with manual winner; paused experiments stop routing (E2E); [x] scheduling, results CSV export
- [x] Conversion ingestion, idempotent by event key (INT)

## 12 Analytics

- [x] Privacy-conscious click persistence (daily HMAC visitor IDs, no raw IP)
- [x] Totals, unique estimates, breakdowns (UI)
- [x] CSV, JSON and PDF analytics exports (E2E)
- [x] Saved reports and revocable public shared reports (E2E)
- [x] Scheduled email reports with CSV/PDF attachments sent by the worker sweep (SCHED)
- [x] Configurable retention (worker sweep present)

## 13 QR codes

- [x] Create from a managed link with style, frame and CTA (E2E, UI with live preview)
- [x] Contrast validation (E2E)
- [x] Distinct per-QR tracked URLs (E2E)
- [x] Bulk generation (E2E)
- [x] Duplicate, archive, restore (E2E); PNG, SVG and PDF downloads from the UI (UI); [x] logo upload

## 14 Campaigns

- [x] Create, duplicate, assign links, goals (E2E, UI)
- [x] Archive campaign, goal progress (E2E); [x] comparison, report export
- [x] UTM builder (UI present)

## 15 Domains

- [x] Platform domain bootstrap
- [x] Custom domain claim; duplicates and unauthorized roles rejected (E2E)
- [x] TXT/CNAME verification that honestly fails without DNS (E2E)
- [x] Fallback URL/error message and removal (E2E); [x] default domain
- [x] UI states that DNS/TLS provisioning is the operator's responsibility (UI)

## 16 Monitoring

- [x] Manual health checks performed by the worker over the network (E2E)
- [x] SSRF protection: private, metadata and IPv4-mapped IPv6 blocked, DNS pinned per hop (UNIT, live check)
- [x] Pause monitoring (E2E); [x] scheduled checks, change notifications, workspace summary

## 17 Security

- [x] Prohibited/blocked domains (E2E)
- [x] Public abuse reporting (E2E, UI) and admin review (E2E)
- [x] Quarantine and restore (E2E)
- [x] Security dashboard with honest reputation/geography mode banner (E2E, UI)
- [x] IP allow/block lists (SCHED); [x] country restrictions using local DB-IP Lite country database (REM, UNIT); private addresses stay unknown

## 18 Approvals

- [x] Workspace approval policy; editor links become PENDING (E2E/INT)
- [x] Approval queue; editors cannot decide; owner approves; link goes live (E2E)
- [x] Request changes, resubmit, reject; rejected link stays private (E2E)

## 19 Developer portal

- [x] Scoped API keys shown once, stored hashed, never listed (E2E)
- [x] Read-only keys cannot write; revoked keys rejected (E2E)
- [x] Key rotation; write-scoped key creates links (E2E); [x] expiry/quotas UI
- [x] OpenAPI JSON and Swagger UI served (`/api/v1/openapi.json`, `/docs`)

## 20 Webhooks

- [x] Create with signing secret; private URLs rejected (E2E)
- [x] Secret rotation, test delivery (E2E)
- [x] Signed delivery attempted over the network with bounded retries (E2E; worker log shows backoff)
- [x] Delivery history UI, manual retry

## 21 Notifications

- [x] Persistent in-app notifications with unread count (UI) and mark-all-read (E2E)
- [x] Email delivery through BullMQ and SMTP (E2E via Mailpit)
- [x] Category filtering (E2E); [x] per-category email preferences UI

## 22 Audit

- [x] Audit log records and search; viewer denied (E2E)
- [x] CSV export (E2E)

## 23 Administration

- [x] Dedicated platform authorization; non-admin denied (E2E)
- [x] Overview, user list, abuse queue, link moderation, blocked domains, jobs (E2E)
- [x] Suspend/reactivate users (suspended session rejected) and policy settings (E2E)

## 24 Settings and 25 public pages

- [x] Settings tabs: profile, security, sessions, appearance, notifications, privacy, workspace (UI)
- [x] Landing, features, auth pages, help, privacy/terms templates, abuse form, 404 (UI)

## 26 UX

- [x] Neutral responsive design; no horizontal overflow at 390px on any app page (UI)
- [x] Light/dark themes, collapsible sidebar, mobile navigation and search (UI)
- [x] Command palette, breadcrumbs, notification and account menus (UI)
- [x] Empty states, error states with retry, toasts, unsaved-change warnings

## 27 Workers

- [x] Click processing, email, notifications, health checks, webhooks (E2E)
- [x] Campaign scheduling, scheduled reports, retention cleanup, expiration notifications (REM, SEC, SCHED)

## 28 Verification

- [x] Type checking, lint, unit tests, production build
- [x] Migration validation (no drift)
- [x] Functional smoke and permission tests (E2E/INT)
- [x] Concurrency regression (one-time link under 8 parallel requests)
- [x] No forbidden future infrastructure or mock functionality

## Progress record

- 2026-12-11 (Codex): source written without running anything.
- 2026-12-11 (Claude): installed dependencies; fixed syntax/type errors; formatted the codebase; applied the migration;
  ran the full stack; added `tests/e2e.ts`; fixed bugs found at runtime (broken outbound HTTP for health checks and
  webhooks, restore-to-draft moderation, archiving drafts, private-IP destinations, over-broad auth rate limit, per-IP
  API limit, unreadable analytics labels, missing short URL on link detail, mobile overflow). See docs/VERIFICATION.md.
- 2026-12-11 (Codex verification): closed all 24 `[~]` entries through dedicated API, browser and worker suites; added local DB-IP Lite country lookup, hardened local proxy trust and nginx DNS refresh, fixed cross-workspace tag update response. All original suites pass. See docs/VERIFICATION.md and docs/REMAINING_VERIFICATION.md.
