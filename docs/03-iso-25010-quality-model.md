# 03 — ISO/IEC 25010 Quality Model

The quality model below maps ScaleLink to the ISO/IEC 25010 product quality characteristics. For each (sub)characteristic the table states the metric, how it was measured, the acceptance target and where the result is recorded. Actual measured values are in `18-metrics-and-measurements.md`; this document defines the model, not the verdicts.

## 1. Functional suitability

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Functional completeness | % of in-scope requirements with ≥1 executed test case | Traceability matrix (09) vs 08 register | 100% | 09, 08 |
| Functional correctness | % test cases with expected result | Case execution results | ≥ 95% of executed, deviations explained | 08, 18 |
| Functional appropriateness | Core user journeys complete end-to-end | Manual walkthrough + browser suite | All primary journeys | 10, 11 |

## 2. Performance efficiency

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Time behaviour | p50/p95/p99 redirect latency; API latency under load | Node load harness (scripts/sqe/perf) | Redirect p95 ≤ 100 ms; API p95 ≤ 300 ms (reads) / 500 ms (writes) | 12, 18 |
| Resource utilisation | CPU/memory stability during 60 s load; no queue backlog growth | Container stats + Redis queue depths | No sustained saturation; queues drain | 12 |
| Capacity | Sustained redirect throughput | Load harness | ≥ 100 rps with 5xx < 1% | 12 |

## 3. Compatibility

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Co-existence | API, web, worker and infra share Redis/Postgres without conflict | Concurrent test suites + queue inspection | No cross-component interference | 11 |
| Interoperability | OpenAPI contract conformance; bearer API keys; webhook HMAC compatibility | Sampled contract checks; signature recomputation | Contract matches runtime for sampled endpoints | 11, 13 |

## 4. Usability

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Learnability / operability | Task completion of login, create link, analytics, QR, webhooks without docs | Manual session notes | Completed unaided | 10 |
| User error protection | Invalid input blocked with actionable messages; destructive actions confirmed | Manual + automated negative cases | No ambiguous silent failures in sampled flows | 10, 11 |
| Accessibility | axe-core critical violations on key pages; keyboard-only reachability | CDP axe injection | 0 critical violations; all forms keyboard usable | 14 |
| Aesthetics / responsiveness | Usable at 375/768/1440 px | Screenshot review | No horizontal scrolling/overlap in sampled pages | 15 |

## 5. Reliability

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Faultless operation | Error rate under load; failed requests during suites | Harness + suite logs | 5xx < 1% under load; no unexpected 5xx in suites | 12 |
| Fault tolerance | Worker restart mid-queue; SMTP outage; DNS failure | SIGTERM test; outbox retries; health retry | No job loss; retries observed | 13, 12 |
| Recoverability | Broken→healthy destination transition; restart recovery | Probes | Recovery within ≤3 checks; clean restart | 13 |
| Data consistency | Alias uniqueness; counters vs events; retention idempotence | DB assertions in integration suite | Exact matches | 11 |

## 6. Security

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Confidentiality | Secrets hashed/shown once; logs redacted; cookies httpOnly | Security suite + log inspection | No secret exposure in sampled output | 13 |
| Integrity | CSRF/origin guard; exact HMAC signatures; RBAC | Negative security cases | All bypass attempts rejected | 13 |
| Non-repudiation | Audit log covers admin actions | Admin case + DB checks | Actions traced to actor | 11, 13 |
| Accountability | Per-workspace scoping; API usage records | Cross-tenant attempts | 403/404, no data leakage | 13 |
| Authenticity | Session cookies signed, 2FA supported | Auth suite | Verified | 11 |

## 7. Maintainability

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Analysability / modifiability | Typecheck/lint zero errors; modular structure | `pnpm typecheck`, `pnpm lint` | Zero errors | 11, 18 |
| Testability | Automated suites cover API/UI/worker; reproducible scripts | Suite inventory | Suites runnable from clean checkout + env | 11 |
| Modularity | Feature modules separated; shared validation package | Code review | Acceptable for scope | 00 |

## 8. Portability / deployability

| Sub-characteristic | Metric | Measurement | Target | Evidence |
| --- | --- | --- | --- | --- |
| Adaptability | Env-schema validated config; local vs docker modes | Env setup + startup | Startup with documented env only | 00, 11 |
| Installability | Migrations + seed + admin provisioning from scratch | Provisioning run | Succeeds | 11 |

## 9. Quality model summary usage

- Characteristics heavily weighted in risk analysis (06): security, functional suitability of redirects/links, reliability of async processing, performance of redirect path.
- Every metric in the tables above is backed by a reproducible command or an artifact path listed in 18/19; no metric is reported without evidence.
