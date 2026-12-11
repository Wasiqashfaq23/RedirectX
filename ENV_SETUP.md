# Environment setup

`DEPLOYMENT.md` is the short hosting checklist. This file covers every variable in `.env.example`. Keep `.env` private; it is ignored by Git. Existing local `.env` secrets are already generated and must remain unchanged while its PostgreSQL volume exists. A copy of the repository alone does not move data: restore a database backup on the VM if you need the current local records there. The API preserves the platform domain's database ID when the hostname changes, so existing link references remain attached.

## Recommended free layout

| Component | Recommendation and limits |
| --- | --- |
| React frontend | Serve the existing nginx container on an [Oracle Always Free VM](https://www.oracle.com/cloud/free/) behind Caddy. [Vercel Hobby](https://vercel.com/docs/plans/hobby) can host Vite static files for free, but this app expects same-origin `/api` cookies and a separate short-link hostname; moving only the frontend there needs a matching HTTPS reverse proxy. |
| Express API, BullMQ worker, Redis | Run the existing containers on the same Always Free VM. Oracle's free VM capacity depends on region and account availability. A continuously running worker is required for queued emails, analytics and scheduled jobs. [Render Free](https://render.com/docs/free) web services sleep after 15 idle minutes; [background workers have no Free plan](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts). Render Free Key Value loses data on restart, so it is unsuitable for durable BullMQ queues. |
| PostgreSQL | Keep the existing persistent Docker volume on the VM. [Neon Free](https://neon.com/blog/how-to-make-the-most-of-neons-free-plan) is a compatible managed PostgreSQL alternative with published compute/storage quotas; moving to Neon requires using its connection string for API, worker and migration services and restoring your data. Render Free Postgres [expires after 30 days](https://render.com/docs/free), so do not use it for semester data. |
| Email | [Brevo Free](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans) supports transactional email with a 300/day allowance. Its SMTP relay supports port [2525](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP). Obtain SMTP credentials and verify a sender/domain in Brevo; test an actual message from the VM. Render Free blocks outbound 25/465/587, another reason not to run this worker there. |

The free plan figures are provider-controlled and can change. No provider account or paid resource is provisioned by this repository. Do not use Upstash HTTP Redis with BullMQ; the supplied worker uses a regular Redis connection and blocking queue commands. Local Redis avoids compatibility uncertainty and quota churn.

## Variables

| Variable | Local value / public hosting value | Where to obtain or configure it |
| --- | --- | --- |
| `NODE_ENV` | `development` locally; hosting override sets `production` for API/worker | Built-in Node setting. Production enables secure cookies and HTTPS validation. |
| `PORT` | `4000` | Internal Express listen port; Caddy forwards to it. |
| `APP_DOMAIN` | Empty locally; set `app.yourdomain.example` | DNS A/AAAA record pointing at the VM. No scheme or path. Caddy uses it for the frontend certificate. |
| `SHORT_DOMAIN` | Empty locally; set a distinct `go.yourdomain.example` | DNS A/AAAA record pointing at the same VM. Caddy sends this host to the ordinary Express redirect handler. |
| `APP_ORIGIN` | `http://localhost:5173` locally; hosting override uses `https://APP_DOMAIN` | Exact browser origin used by CORS, CSRF, verification and invitation links. |
| `PUBLIC_API_URL` | Local API URL; hosting override uses `https://SHORT_DOMAIN` | Public API address; must use HTTPS. Browser management calls remain same-origin `/api` through nginx. |
| `SHORT_BASE_URL` | Local API URL; hosting override uses `https://SHORT_DOMAIN` | Public short URL base. Must have no path and match `PLATFORM_DOMAIN`. |
| `PLATFORM_DOMAIN` | `localhost` locally; hosting override uses `SHORT_DOMAIN` | Hostname used to resolve platform short codes. Existing platform domain is renamed in place when hosting to preserve its link foreign keys. |
| `POSTGRES_USER`, `POSTGRES_DB` | Existing local values | Docker PostgreSQL account and database names; choose before first deployment. |
| `POSTGRES_PASSWORD` | Existing random secret; keep it | Generate with `python3 -c 'import secrets; print(secrets.token_urlsafe(32))'` only for a **new** database. Changing it in `.env` does not change a password already stored in a PostgreSQL volume. |
| `DATABASE_URL` | Local host URL in `.env` | Compose overrides API, worker and migration URLs to the internal `postgres` service using the three variables above. For Neon, obtain the PostgreSQL URL in the Neon dashboard and configure it consistently for all three services before migration. |
| `REDIS_URL` | Localhost locally, `redis://redis:6379` inside Compose | Compose override already uses its private Redis container. Do not expose Redis publicly. |
| `ENCRYPTION_KEY` | Existing 64-digit hex secret; keep it | Generate for a fresh installation with `python3 -c 'import secrets; print(secrets.token_hex(32))'`. Losing/changing it breaks encrypted queued mail and webhook secrets. |
| `VISITOR_HASH_KEY` | Separate existing secret, at least 64 characters | Generate independently. Changing it changes visitor estimates. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Mailpit locally; public: `smtp-relay.brevo.com`, `2525`, `false` | Brevo SMTP settings. Production requires TLS (STARTTLS on port 2525); the worker refuses local Mailpit settings in production. |
| `SMTP_USER`, `SMTP_PASSWORD` | Empty locally; required publicly | Brevo SMTP relay credentials, **not** account login credentials; find them under Brevo SMTP/API settings. |
| `SMTP_FROM` | Development sender locally; public: a verified sender address | Add and verify it in Brevo before sending. Production rejects `@localhost`. Configure SPF/DKIM as instructed by Brevo if you own the domain. |
| `TRUST_PROXY_HOPS` | `0` locally; hosting override sets `1` | Only use one hop with the supplied Caddy/nginx topology. Do not expose the API around Caddy or trust client-supplied forwarding headers. |
| `TRUST_GEO_HEADERS` | `false` | Local DB-IP Lite lookup is used instead. Leave disabled unless you control a header-sanitizing ingress. |
| `GEO_COUNTRY_DB` | Optional local path; Compose mounts `data/geo/country.csv.gz` | Run `python3 scripts/update-geography.py`, then restart API. See [geography instructions](docs/GEOGRAPHY.md). Dataset is ignored by Git. |
| `REPUTATION_MODE` | `local` | Uses configured prohibited domains. `external` requires an actual provider; do not enable without it. |
| `REPUTATION_URL`, `REPUTATION_API_KEY` | Empty in local-rule mode | Only if you choose an external reputation provider. Obtain the endpoint and credential from that provider. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Empty unless provisioning | Optional initial administrator command `pnpm admin:provision`; use your own email and a generated password of at least 12 characters, then remove the password from the environment and enroll TOTP. Never commit it. |

## Custom short domains

The application verifies a custom domain claim in the database, but the host must also reach Express over HTTPS. For each verified custom hostname, add a Caddy site block such as `custom.example.com { reverse_proxy api:4000 }` to `Caddyfile`, point its DNS at the VM, then reload Caddy. Caddy obtains that hostname's certificate. Removing a custom domain from ScaleLink does not automatically edit Caddy or DNS; remove its block separately. The two configured platform hostnames need no manual Caddy edits.

## Public-host checks

After DNS resolves and Caddy has HTTPS certificates, confirm that `https://APP_DOMAIN/api/v1/config` returns the configured short base; register a test user, receive the verification email, create a link, visit `https://SHORT_DOMAIN/<code>`, and confirm its click appears in analytics after the worker processes it. Send a scheduled report or test notification to confirm SMTP and BullMQ. The ordinary Express redirect remains separate from any future high-throughput redirect service.
