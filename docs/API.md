# ScaleLink management API

Interactive documentation is served by the API at `/docs`. The versioned document is `/api/v1/openapi.json`; a repository copy lives in `docs/api/openapi.json`. Route coverage is generated from implemented controllers, and the served document adds shared and extracted inline Zod request-body schemas. Documentation and schema behavior still require runtime validation before release.

## Authentication and scoping

Browser sessions use `sl_session` (HttpOnly, SameSite=Lax, Secure in production). For state changes, send `X-CSRF-Token` equal to `sl_csrf` and the configured application Origin. Do not persist session material in local storage. Remember-me sessions last 30 days; other server sessions last 24 hours. Session revocation is checked against PostgreSQL on requests.

API keys use `Authorization: Bearer <secret>` plus `X-Workspace-Id`. Keys are hashed, workspace-specific, revocable, expiring, and quota-limited. `read` enables reads, `write` enables editor-level writes, and `conversions` permits conversion ingestion. Keys cannot manage account security, ownership, or administrator-level resources. Generation and rotation display the secret once.

Workspace permissions are enforced on the API. Owner > Administrator > Editor > Viewer. API callers cannot select a workspace by changing an identifier unless their membership or key grants access to that workspace. Unknown and unauthorized resource IDs do not disclose another workspace's records.

## Responses

Success: `{ "data": ... }`. Paginated endpoints include `{ "meta": { "page", "limit", "total", "pages" } }`. Bulk imports/updates return HTTP 207 with per-item success or failure. Validation returns 422 with field issues; conflict and stale updates return 409; authentication returns 401; authorization/CSRF returns 403; missing resources return 404; rate limits return 429.

Dates use ISO 8601. Link destinations and fallbacks accept HTTP/HTTPS URLs without embedded credentials. Custom aliases use 3–64 letters, digits, underscore, or hyphen and cannot conflict with reserved application routes. Domain/alias uniqueness is enforced by PostgreSQL. Rule dates/times are evaluated in UTC; weekdays use 0 for Sunday. Conditions with unknown attributes never match, including negative operators. Rules are evaluated by ascending priority. Variant weights must sum to 100.

## Conversion ingestion

POST `/api/v1/conversions` using a key scoped to `conversions` or `write`:

```json
{"linkId":"your_link_id","eventKey":"unique_external_event_id","goal":"signup","value":0,"clickEventId":"optional_actual_click_id"}
```

`eventKey` is unique within the workspace for idempotency. If a click ID is provided, it must belong to the specified link and workspace; its actual variant and visitor attribution are used. Unattributed events remain unattributed. There is no fabricated conversion tracking or public unauthenticated conversion write endpoint.

## Webhooks

The payload is `{ "id", "event", "createdAt", "data" }`. `X-ScaleLink-Id` is the deduplication identifier. `X-ScaleLink-Timestamp` is UNIX seconds. `X-ScaleLink-Signature` is `v1=<hex HMAC-SHA256(secret, timestamp + "." + rawBody)>`. Verify the timestamp within five minutes, compare signatures in constant time, and deduplicate by event ID. Return a 2xx response after durably accepting the event.

Delivery is at least once, with at most five attempts per automatic run, exponential backoff, ten-second request deadlines, bounded response bodies, and DNS-pinned public-network-only connections. Webhook redirects are rejected. Manual retries reuse the event ID. Secret rotation immediately replaces the signing secret; coordinate consumer rotation accordingly.

Subscriptions support link.created, link.updated, link.deleted, link.expired, link.disabled, link.threshold, destination.unhealthy, destination.recovered, campaign.started, campaign.ended, abuse.received, and link.quarantined. Delivery history records actual status, response code, attempt count, and errors.

## Exports

Link and audit exports support CSV/JSON. Analytics exports support CSV/JSON/PDF. CSV output neutralizes formula-leading values. Browser downloads include the selected workspace header. Link and audit exports stream all authorized rows using database cursors and HTTP backpressure. Exports reflect data read during the export and are not a historical database snapshot.
