# 12 — Performance Testing

| Field | Value |
| --- | --- |
| Script | `scripts/sqe/perf.ts` |
| Raw results | `test-results/perf/results.json`, log `test-results/perf/run.log` |
| Date | 2026-12-17 |
| Environment | Single host (loopback client + server share CPU/disk): Node v26.14.0, API running via `tsx watch` dev server on :4000, worker native process, PostgreSQL 17 + Redis 7.4 + Mailpit containers |
| Workload | Disposable workspace owner (`sqe-perf-*`), one active link `https://example.com/sqe-performance`; redirects executed with `redirect: 'manual'`; API load held an authenticated session |
| Anti-abuse handling | Redirect limiter (`services/redirect.ts`: 120 req/min/IP) was measured separately (PERF-REDIR-LIMIT). Load tests rotated loopback source addresses (127.0.20.1–180) so no address exceeded its quota, measuring the application path rather than the limiter. |
| Thresholds | From `docs/02-system-requirements.md` NFR-PERF-01/02/03 |

> These numbers characterise the **local dev topology** and should not be read as production capacity. They are still valid evidence that the redirect path's per-click serialization is a bottleneck (DEF-004).

## 1. Results

| Metric | Requests | Concurrency | Duration (s) | RPS | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Error rate | Threshold | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERF-REDIR-SEQ | 150 | 1 | 10.43 | 14.4 | 62.84 | 106.43 | 122.97 | 156.56 | 0% | Informational baseline (no threshold) | **PASS** |
| PERF-REDIR-LOAD | 447 | 50 | 20 | 22.4 | 2357.02 | 3707.68 | 3957 | 4311.36 | 0.224% | p95 <= 100 ms, p99 <= 250 ms, error rate < 1% | **FAIL** |
| PERF-REDIR-SUSTAINED | 1856 | 40 | 60 | 30.9 | 1286.8 | 1730.1 | 1956.26 | 2424.37 | 0% | >= 100 redirects/s sustained for 60 s without 5xx | **FAIL** |
| PERF-REDIR-LIMIT | 125 | 1 | 6.68 | 18.7 | 54.93 | 59.74 | 62.36 | 70.6 | 4% | First 120 requests return 302; subsequent requests return 429 | **PASS** |
| PERF-API-READ | 982 | 20 | 10 | 98.2 | 192.5 | 286.62 | 347.26 | 419.22 | 0% | p95 <= 300 ms, error rate < 1% | **PASS** |
| PERF-API-CREATE | 663 | 20 | 10 | 66.3 | 294.59 | 401.54 | 510.69 | 553.69 | 0% | p95 <= 500 ms, error rate < 1% | **PASS** |

## 2. Metric notes

- **PERF-REDIR-SEQ**: Informational baseline; shows sequential latency dominates by per-click DB work.
- **PERF-REDIR-LOAD**: Closed-loop 50 workers, 20 s, rotating source IPs. 1 request failed at socket level (status 0). Latency threshold not met.
- **PERF-REDIR-SUSTAINED**: 150 rps paced target for 60 s; achieved 30.9 rps, 0 errors, p95 1.73 s → NFR-PERF-03 not met.
- **PERF-REDIR-LIMIT**: Fresh IP: first 120 requests 302, next 5 return 429; verifies anti-abuse limiter (also caps single-IP throughput at 2 rps).
- **PERF-API-READ**: 20 concurrent workers, 10 s, GET /links?limit=50 → p95 ≤ 300 ms met.
- **PERF-API-CREATE**: 20 concurrent workers, 10 s, POST /links → p95 ≤ 500 ms met.

## 3. Analysis

### 3.1 Redirect path (NFR-PERF-01, NFR-PERF-03 — NOT MET, DEF-004)

- Sequential baseline: p95 ≈ 106 ms per redirect even with zero concurrency; every redirect performs a database transaction.
- At 50 concurrent workers, throughput collapsed to **22.4 rps** with **p95 3,707.68 ms** (37× the 100 ms threshold) and p99 3,957 ms, while errors stayed < 1% (one socket-level status 0). The latency p95 threshold is clearly violated even before counting the error-rate criterion.
- Paced 150 rps for 60 s completed **1,856** requests (**30.9 rps**) with 0% errors and **p95 1,730 ms**; the requirement of ≥ 100 redirects/s sustained for 60 s was not met.
- **Root cause (code inspection + measurements):** `apps/api/src/services/redirect.ts` wraps each click in `db.$transaction` with `SELECT ... FROM "Link" WHERE id=... FOR UPDATE`, then re-reads workspace/settings with `FOR SHARE`, increments `clickCount`, and synchronously inserts a `ClickEvent`. Every redirect to the same link is serialised on the `Link` row, and each transaction includes multiple round trips and a write. This is deliberate for enforcing `maxClicks`/`oneTime` exactly, but caps hot-link throughput.
- The anti-abuse limiter is an independent cap: 120 requests/minute/IP (~2 rps) as verified by PERF-REDIR-LIMIT. Production deployments behind a proxy/CDN must set `TRUST_PROXY_HOPS` (> 0) so client IPs are distinguished; otherwise all traffic behind one NAT/proxy shares a 120/min bucket (documented as a deployment risk).

### 3.2 API endpoints (NFR-PERF-02 — MET)

- Authenticated `GET /links?limit=50` at 20 concurrent workers: **98.2 rps**, p95 **286.62 ms** (≤ 300 ms), 0% errors.
- Authenticated `POST /links` at 20 concurrent workers: **66.3 rps**, p95 **401.54 ms** (≤ 500 ms), 0% errors.
- Both passed, albeit close to thresholds on the dev server; results reflect workspace scoping queries and creation writes including revisions/audit.

### 3.3 Anti-abuse rate limit (FR-PLT-04)

- A fresh source address sending 125 rapid sequential redirects received **120 × 302** then **5 × 429** (median 54.93 ms, p95 59.74 ms), confirming deterministic per-IP limiting and that no request exceeds the configured bucket.

## 4. Conclusion and recommendations

- NFR-PERF-02 passes; NFR-PERF-01 and NFR-PERF-03 fail in this environment on a single hot link → **DEF-004 (Open, performance)**.
- Recommended direction (see 21): batch click accounting/event writes through Redis/queue, use an atomic counter/limited pessimistic lock only when `maxClicks`/`oneTime` require exactness, cache link resolution, run the API as a production build (`node dist`), separate load generator from server, and validate against a production-like proxy/CDN setup.
- Re-run this script after any redirect-path change; pass thresholds are encoded in `scripts/sqe/perf.ts`.
