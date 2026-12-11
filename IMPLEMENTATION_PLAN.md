# ScaleLink 2.0 implementation plan

## Execution contract

Implement at this repository root. Preserve user files. The original dependency gate has been cleared: dependencies are installed and the stack has been built, migrated and tested (see docs/VERIFICATION.md). No approval checkpoint between phases. Record implementation separately from verification; unchecked features are not complete. No mocks, fabricated metrics, paid services, or future redirect performance infrastructure.

## Architecture

React/Vite SPA and Express REST API; PostgreSQL/Prisma is authoritative. Opaque, hashed sessions in HttpOnly cookies; synchronizer CSRF tokens; explicit workspace membership and API scopes on every protected resource. Argon2id passwords, encrypted TOTP seeds, hashed single-use tokens. A shared deterministic redirect contract isolates the ordinary redirect handler. Redis backs rate limits and BullMQ; durable database click records prevent lost or duplicated analytics. Background processors perform aggregation, mail, health checks, webhooks, and scheduling. External DNS/reputation/geographic/TLS capabilities report their actual state.

## Ordered phases and acceptance gates

1. **Foundation:** workspace manifests, configuration, relational schema, auth/session/2FA, account management, workspace lifecycle and roles, accessible responsive shell. Verify registration → verification → login → workspace selection, cross-tenant denial and session revocation.
2. **Core links:** domain-scoped uniqueness, lifecycle, folders/tags, revision history, bulk operations, protection and isolated redirect resolution. Verify concurrent one-time/capped redirects, unknown/expired/protected responses and bulk authorization.
3. **Advanced routing:** typed deterministic rules and visual builder, simulation, weighted persistent experiments, approvals. Verify unknown attributes, stable allocation, weight validation and mandatory review after edits.
4. **Analytics/campaigns:** durable events, aggregation, date comparisons, real dashboards, campaigns, UTM builder, QR attribution and exports, conversions, reports. Verify deduplication, retention, real conversion counts and distinct QR URLs.
5. **Integrations:** verified domain routing, bounded DNS-pinned SSRF-safe health requests, security/moderation, persistent notifications and SMTP. Verify private IPv4/IPv6, redirects, DNS rebinding, verification tokens and honest unavailable integration states.
6. **Enterprise:** scoped hashed API keys, bounded signed webhooks, immutable audit records, platform-only admin, account export/deletion and settings. Verify every management permission, export secret redaction, signatures and ownership invariants.
7. **Completion:** public routes and documentation, workflow review against FEATURES.md, generated migration validation, typecheck/lint/build and smoke/integration tests after installation gate clears. Resolve failures before marking verified.

## Implementation decisions

- Personal and organization workspaces use the same membership enforcement; one owner is tracked by Workspace.ownerId and transactional role changes.
- The platform domain is represented by a shared domain record; custom domains are workspace-owned and must be DNS-verified before routing.
- Visitors are pseudonymized using a daily HMAC of IP and user-agent; raw IPs are not persisted. Geography remains unknown without a trusted configured ingress.
- Expiration, schedule, quotas, approval and workspace suspension are enforced synchronously at redirect time, independent of workers.
- Secure outbound HTTP resolves and validates every DNS address, pins a validated address to the connection, and revalidates each redirect.
- Frontend uses neutral CSS variables, blue actions, system fonts, semantic forms, Radix focus-managed dialogs and accessible table/chart alternatives. No decorative external assets.
- Dependencies are pinned in `pnpm-lock.yaml`; Docker images install with `--frozen-lockfile`.
- Source is formatted with Prettier (`pnpm format`).

## Persistent progress

- 2026-12-11: inspected root and ancestor instructions; no existing application files. Created pnpm monorepo manifests and frontend/backend configuration. Dependency/runtime verification is blocked by the user's explicit installation gate, not by an attempted environment check.
