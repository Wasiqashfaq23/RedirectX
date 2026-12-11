# Basic public hosting

Use an [Oracle Always Free VM](https://www.oracle.com/cloud/free/) for the existing Docker web, API, Redis, PostgreSQL and worker services. A continuously running VM keeps BullMQ jobs active. Point two DNS names at it: `APP_DOMAIN` for the dashboard and `SHORT_DOMAIN` for redirects. Allow inbound ports 80 and 443; keep database, Redis and the application’s local ports private.

Copy `.env.example` to `.env` on the VM, retain your existing secrets and database backup if migrating, and fill the hosting and SMTP values using [ENV_SETUP.md](ENV_SETUP.md). Download the [free country dataset](docs/GEOGRAPHY.md). Then run:

```sh
docker compose -f docker-compose.yml -f docker-compose.hosting.yml up -d --build
```

The migration service applies schema changes; Caddy obtains HTTPS certificates. Verify registration, the emailed verification link, a short redirect, analytics and a queued email/job. Keep the future high-throughput redirect service separate. Free VM capacity and service quotas are not guaranteed; check the provider console before deploying.
