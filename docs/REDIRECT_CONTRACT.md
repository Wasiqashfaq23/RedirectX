# Replaceable redirect service contract

The current redirect is an ordinary Express handler in `apps/api/src/services/redirect.ts` with visitor HTML in `routes/redirect.ts`. It is not a performance benchmark or distributed architecture.

## Resolution and eligibility

Resolve the actual Host (including custom domain, excluding port) against CustomDomain.hostname. Require verifiedAt and an unsuspended owning workspace. Look up the unique (domainId, code) pair. Do not trust geographic headers unless a trusted ingress strips external values and sets them itself.

Check link and workspace availability, activation, expiration, mandatory approval, country restrictions, network allow/block lists, protected-link grant, preview, maximum clicks, and one-time use. Unknown geography never satisfies an allowlist or negative rule condition. Rule date/time is UTC. Every rule destination remains an HTTP/HTTPS URL and is subject to prohibited-domain checks.

For enabled rules, evaluate ascending priority and take the first match. If no rule matches, use the configured routing fallback or the original destination. Without enabled rules, use the original destination. An active experiment is eligible only if no rule matched and its actual time window is open. Allocate a deterministic HMAC bucket into weights totaling 100. Apply unhealthy fallback if explicitly enabled and health status is broken, then apply stored UTM parameters without discarding other query parameters or fragments.

The transaction locks the link row, rejects a stale configuration, atomically increments clickCount, and persists a successful ClickEvent. One-time and capped links cannot be overspent. Concurrent edits can produce a retriable 409. PostgreSQL is authoritative; no link cache is read by this implementation. Management paths call invalidation hooks so a future cache can be integrated without changing controllers.

## Analytics event

ClickEvent.id is a globally unique idempotency key. Record workspace/link, timestamp, success/reason, pseudonymous daily visitor ID, destination, country/region when available, device/OS/browser/language, referrer hostname, stored UTM fields, selected rule/variant, validated QR identifier, campaign, and bot estimate. Do not retain raw visitor IP addresses. Failed eligibility attempts are separate from successful clicks. Password and preview challenges do not count as successful visits. A durable database event is accepted before a best-effort queue handoff. A worker periodically recovers unprocessed events and atomically marks each processed with its aggregate increment.

The daily visitor HMAC rotates the identifier each UTC day. Experiment assignment uses an experiment-specific HMAC to remain stable for the same network/user-agent combination throughout the experiment. Both are estimates rather than identities; the secret is deployment-specific.

## Future service boundary

A standalone redirect service may later consume a versioned snapshot of Link, CustomDomain, WorkspaceSettings, ordered RedirectRules, and active ExperimentVariants. It must preserve eligibility semantics, database-safe click claims, event idempotency, revocation and invalidation behavior, and privacy limits. No C++, clustering, distributed caches, high-throughput load tests, Kubernetes, or cloud benchmarking are part of this implementation.
