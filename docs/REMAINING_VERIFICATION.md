# Verification closure map

This map tracks the 24 checklist entries that contained `[~]` at the start of the verification pass. One entry can contain several workflows. Test names describe executable checks, not source inspection.

| # | Original unverified entry | Evidence |
|---|---|---|
| 1 | Graceful shutdown with work in progress | `test:security`: SIGTERM with queued health work exits 0, restart completes work, API remains healthy. This is a bounded functional check, not a load benchmark. |
| 2 | Environment validation and secret redaction | `test:security`: five invalid configuration cases refuse startup. `test:remaining`: injected cookie/auth/CSRF/query markers absent from logs. |
| 3 | Remember me and expiration | `test:remaining`: persistent/nonpersistent cookie attributes, 30-day database lifetime, expired session denied. |
| 4 | Profile picture upload | `test:remaining`: valid PNG persisted; SVG, invalid bytes and remote URL rejected. `test:browser`: file upload, persisted value and decoded image render. |
| 5 | Workspace name/slug/logo/description | `test:remaining`: edit and persistence assertions. |
| 6 | Invitation decline and expiry sweep | `test:remaining`: decline persists, expired pending invitation becomes EXPIRED. |
| 7 | Previous-period click growth | `test:remaining`: two historical successes and one current success produce exactly -50%. |
| 8 | Campaign assignment from link form | `test:browser`: select campaign, create managed link, confirm server relationship. |
| 9 | Pinned and recently accessed links | `test:remaining`: pinned-first order and per-user access order. |
| 10 | Campaign/domain filters | `test:remaining`: combined filters return the correct scoped link. |
| 11 | Grid and bulk selection UI | `test:browser`: toggle grid, select table rows, archive and confirm persisted statuses. |
| 12 | Drag/drop, conflict warnings, rule analytics | `test:browser`: actual browser drag events, save, reload, conflict warning. `test:remaining`: real redirect produces named rule breakdown. |
| 13 | Experiment scheduling and CSV | `test:remaining`: before/during/after time-window redirects. `test:browser`: download CSV and assert real variant ID. |
| 14 | Configurable retention | `test:remaining` and `test:security`: configured cutoff, old/current click rows, aggregate/conversion/health rows, repeated cleanup. |
| 15 | QR logo upload | `test:browser`: native file input, live configuration, saved data URI. |
| 16 | Campaign comparison/report export | `test:remaining`: real campaign traffic isolation and CSV endpoint. `test:browser`: 1-vs-0 comparison and downloaded report. |
| 17 | UTM builder | `test:browser`: encoding, existing parameters, fragment, generated URL used to create a real link. |
| 18 | Default workspace domain | `test:remaining`: verified platform domain saved as default and applied on link creation. |
| 19 | Scheduled health, change notifications, summary | `test:remaining`: due schedule runs and summary includes result. `test:security`: real failure and recovery notifications. |
| 20 | Country restrictions | `test:remaining`: real offline dataset, allowed/blocked/unknown countries, named rule selection, persisted geography, forged headers denied. `test`: IPv4/IPv6/mapped/private lookup checks. |
| 21 | API-key expiry/quota UI | `test:browser`: form saves expiry and quotas. `test:remaining`: excess quota 429, expired key 401. |
| 22 | Webhook history/retry UI | `test:remaining`: real HTTP attempt/history and retry. `test:browser`: history dialog and retry action. |
| 23 | Per-category email preferences UI | `test:browser`: saved switches. `test:security`: disabled category suppressed, enabled in-app category persists with email disabled. |
| 24 | Campaign/report/retention/expiration jobs | `test:remaining`: activation/completion, upcoming/expired notifications, retention. Original `test:scheduled`: emailed report attachments and next-run advancement. |

External production integrations remain operator responsibilities in [PRODUCTION.md](PRODUCTION.md). This pass does not verify external DNS ownership/TLS provisioning, production SMTP deliverability, paid reputation providers, or high-load performance.
