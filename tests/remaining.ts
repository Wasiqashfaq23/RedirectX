/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API/CDP response envelopes are asserted at runtime. */
/** Verification of previously unexercised workflows. Uses only disposable test-owned records. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { Client, createClient, check, passed, base, origin, password, suffix, mailToken } from './helpers.js';
import { sql, quote as q, waitFor, workerJob } from './runtime.js';
const owner = await createClient('remaining'),
  other = await createClient('remaining-other');
const data = async (c: Client, path: string, method = 'GET', body?: unknown) => {
  const r = await c.call(path, method, body);
  assert.ok(r.status < 300, `${method} ${path}: ${JSON.stringify(r.result)}`);
  return r.result.data;
};
try {
  // Session cookie lifetime and authoritative expiry.
  const remembered = new Client();
  await data(remembered, '/auth/login', 'POST', { email: owner.email, password, remember: true });
  const sessions = await data(remembered, '/auth/sessions');
  check(
    'remember-me session lasts 30 days',
    sessions.some((s: any) => Date.parse(s.expiresAt) - Date.now() > 29 * 86400000),
  );
  sql(
    `UPDATE "Session" SET "expiresAt"=now()-interval '1 second' WHERE "userId"=${q(owner.userId)} AND "expiresAt">now()+interval '2 days';`,
  );
  check('expired session is rejected', (await remembered.call('/auth/me')).status === 401);
  const plain = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: owner.email, password, remember: false }),
  });
  check(
    'non-remembered session has no persistent cookie',
    plain.headers
      .getSetCookie()
      .filter((c) => c.startsWith('sl_session='))
      .every((c) => !c.includes('Expires=') && /HttpOnly/i.test(c)),
  );
  const persistent = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: owner.email, password, remember: true }),
  });
  check(
    'remembered cookie has expiration',
    persistent.headers.getSetCookie().some((c) => c.startsWith('sl_session=') && c.includes('Expires=')),
  );
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7XcAAAAASUVORK5CYII=';
  check(
    'profile PNG persists',
    (await data(owner, '/account', 'PATCH', { avatarUrl: png })).avatarUrl === png,
  );
  for (const avatarUrl of [
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'data:image/png;base64,YmFk',
    'https://example.com/x.png',
  ])
    check(
      'unsafe profile image rejected',
      (await owner.call('/account', 'PATCH', { avatarUrl })).status === 422,
    );
  const edited = await data(owner, '/workspaces/current', 'PATCH', {
    name: 'Verified workspace',
    slug: `verified-${suffix}`,
    description: 'Verified description',
    logoUrl: 'https://example.com/logo.png',
  });
  check(
    'workspace metadata persists',
    edited.name === 'Verified workspace' &&
      edited.slug === `verified-${suffix}` &&
      edited.description === 'Verified description' &&
      edited.logoUrl.endsWith('/logo.png'),
  );
  await data(owner, '/workspaces/current/invitations', 'POST', { email: other.email, role: 'VIEWER' });
  const invite = await mailToken(other.email, 'invitation');
  await data(other, '/workspaces/invitations/respond', 'POST', { token: invite, accept: false });
  check(
    'invitation decline persisted',
    sql(
      `SELECT status FROM "Invitation" WHERE "workspaceId"=${q(owner.workspace)} AND email=${q(other.email)};`,
    ) === 'DECLINED',
  );
  await data(owner, '/workspaces/current/invitations', 'POST', {
    email: `expired-${suffix}@example.test`,
    role: 'VIEWER',
  });
  sql(
    `UPDATE "Invitation" SET "expiresAt"=now()-interval '1 second' WHERE "workspaceId"=${q(owner.workspace)} AND status='PENDING';`,
  );
  const campaign = await data(owner, '/campaigns', 'POST', { name: 'Comparison A', status: 'ACTIVE' });
  const campaignB = await data(owner, '/campaigns', 'POST', { name: 'Comparison B', status: 'ACTIVE' });
  const domains = await data(owner, '/domains'),
    platform = domains.find((d: any) => d.platform);
  await data(owner, '/workspaces/current/settings', 'PUT', {
    defaultDomainId: platform.id,
    retentionDays: 7,
  });
  const link = await data(owner, '/links', 'POST', {
    destination: 'https://example.com/base',
    title: 'Verification link',
    campaignId: campaign.id,
    pinned: true,
  });
  const second = await data(owner, '/links', 'POST', {
    destination: 'https://example.com/second',
    title: 'Second link',
    campaignId: campaignB.id,
  });
  check('default domain applied', link.domainId === platform.id);
  check('campaign assignment persists', link.campaignId === campaign.id);
  check('pinned links sort first', (await data(owner, '/links'))[0].id === link.id);
  await data(owner, `/links/${link.id}`);
  await new Promise((r) => setTimeout(r, 25));
  await data(owner, `/links/${second.id}`);
  check('recently accessed order', (await data(owner, '/links?sort=lastAccessedAt'))[0].id === second.id);
  check(
    'campaign/domain filters',
    (await data(owner, `/links?campaignId=${campaign.id}&domainId=${platform.id}`)).length === 1,
  );
  const conditions = { mode: 'AND', conditions: [{ field: 'country', operator: 'eq', value: 'US' }] };
  await data(owner, `/links/${link.id}/rules`, 'PUT', {
    rules: [
      {
        id: randomUUID(),
        name: 'US visitors',
        priority: 0,
        enabled: true,
        destination: 'https://example.com/us',
        conditions,
      },
    ],
  });
  // Exercise actual redirect controller with a known public socket IP, without adding a spoofable public endpoint.
  const runGeo = (ip: string) =>
    JSON.parse(
      execFileSync(
        'docker',
        [
          'compose',
          'exec',
          '-T',
          'api',
          'node',
          '--input-type=module',
          '-e',
          `const {redirect}=await import('./apps/api/dist/services/redirect.js');const req={params:{code:${JSON.stringify(link.code)}},headers:{host:'localhost','user-agent':'Verification'},ip:${JSON.stringify(ip)},method:'GET',query:{},cookies:{},get(name){return this.headers[name.toLowerCase()]}};try{const result=await redirect(req);console.log(JSON.stringify({destination:result.destination}))}catch(e){console.log(JSON.stringify({status:e.status,code:e.code}))}const {jobs,redis}=await import('./apps/api/dist/lib/redis.js');await jobs.close();await redis.quit();const {db}=await import('./packages/database/dist/index.js');await db.$disconnect();`,
        ],
        { encoding: 'utf8' },
      ).trim(),
    );
  const us = runGeo('8.8.8.8');
  check(
    'real public-IP country rule selects US destination',
    JSON.stringify(us).includes('https://example.com/us'),
  );
  await data(owner, `/links/${link.id}`, 'PATCH', { allowedCountries: ['US'] });
  check('known country allowed', JSON.stringify(runGeo('8.8.8.8')).includes('https://example.com/us'));
  check('unknown private geography denied', runGeo('127.0.0.1').code === 'COUNTRY_RESTRICTED');
  const spoof = await fetch(`${base}/${link.code}`, {
    redirect: 'manual',
    headers: { 'X-Forwarded-For': '8.8.8.8', 'X-Geo-Country': 'US' },
  });
  check('untrusted geo and forwarding headers cannot bypass country allowlist', spoof.status === 403);
  await data(owner, `/links/${link.id}`, 'PATCH', { allowedCountries: [], blockedCountries: ['US'] });
  check('country blocklist enforced', runGeo('8.8.8.8').code === 'COUNTRY_BLOCKED');
  await data(owner, `/links/${link.id}`, 'PATCH', { blockedCountries: [] });
  let analytics = await data(owner, `/analytics?linkId=${link.id}`);
  check(
    'country analytics and rule breakdown persisted',
    JSON.stringify(analytics.breakdowns).includes('US') &&
      JSON.stringify(analytics.breakdowns).includes('US visitors'),
  );
  // Move only fixture clicks to defined historical windows; current/previous math must use actual records.
  sql(
    `UPDATE "ClickEvent" SET "createdAt"=now()-interval '2 days' WHERE "linkId"=${q(link.id)} AND success=true;`,
  );
  await fetch(`${base}/${link.code}`, { redirect: 'manual' });
  const from = new Date(Date.now() - 86400000).toISOString(),
    to = new Date(Date.now() + 1000).toISOString();
  analytics = await data(owner, `/analytics?linkId=${link.id}&from=${from}&to=${to}`);
  check(
    'previous-period growth computed from records',
    analytics.previousClicks === 2 && analytics.clicks === 1 && analytics.growth === -50,
  );
  const a = await data(owner, `/analytics?campaignId=${campaign.id}`),
    b = await data(owner, `/analytics?campaignId=${campaignB.id}`);
  check('campaign comparison uses distinct real traffic', a.clicks > 0 && b.clicks === 0);
  check(
    'campaign CSV report export',
    (await owner.call(`/analytics?campaignId=${campaign.id}&format=csv`)).status === 200,
  );
  // Experiment schedule enforced synchronously as well as by sweep.
  const exp = await data(owner, `/links/${second.id}/experiments`, 'POST', {
    name: 'Scheduled experiment',
    startsAt: new Date(Date.now() + 3600000).toISOString(),
    endsAt: new Date(Date.now() + 7200000).toISOString(),
    variants: [
      { name: 'A', destination: 'https://example.com/a', weight: 100 },
      { name: 'B', destination: 'https://example.com/b', weight: 0 },
    ],
  });
  await data(owner, `/experiments/${exp.id}`, 'PATCH', { status: 'SCHEDULED' });
  check(
    'future experiment uses default',
    (await fetch(`${base}/${second.code}`, { redirect: 'manual' })).headers.get('location') ===
      'https://example.com/second',
  );
  sql(`UPDATE "Experiment" SET "startsAt"=now()-interval '1 minute' WHERE id=${q(exp.id)};`);
  check(
    'due experiment routes variant',
    (await fetch(`${base}/${second.code}`, { redirect: 'manual' })).headers.get('location') ===
      'https://example.com/a',
  );
  sql(`UPDATE "Experiment" SET "endsAt"=now()-interval '1 second' WHERE id=${q(exp.id)};`);
  check(
    'ended experiment stops routing immediately',
    (await fetch(`${base}/${second.code}`, { redirect: 'manual' })).headers.get('location') ===
      'https://example.com/second',
  );
  const key = await data(owner, '/api-keys', 'POST', { name: 'Quota', scopes: ['read'], dailyQuota: 1 });
  const keyed = new Client();
  keyed.bearer = key.secret;
  keyed.workspace = owner.workspace;
  check('API key quota first request allowed', (await keyed.call('/links')).status === 200);
  check('API daily quota enforced', (await keyed.call('/links')).status === 429);
  await data(owner, `/api-keys/${key.id}`, 'PATCH', { expiresAt: new Date(Date.now() - 1000).toISOString() });
  check('expired API key rejected', (await keyed.call('/links')).status === 401);
  // Cross-workspace matrix: both reads and mutations must remain scoped.
  const folder = await data(owner, '/folders', 'POST', { name: 'Private folder' }),
    tag = await data(owner, '/tags', 'POST', { name: 'Private tag', color: '#123456' });
  const qr = await data(owner, '/qr-codes', 'POST', {
    linkId: link.id,
    title: 'Private QR',
    configuration: {
      foreground: '#000000',
      background: '#ffffff',
      size: 256,
      errorCorrection: 'H',
      logo: png,
    },
  });
  const report = await data(owner, '/reports', 'POST', { name: 'Private report', filters: {} });
  const webhook = await data(owner, '/webhooks', 'POST', {
    name: 'History test',
    url: 'https://example.com/scalelink-webhook',
    events: ['link.created'],
  });
  for (const [path, method, body] of [
    [`/links/${link.id}`, 'PATCH', { title: 'attack' }],
    [`/links/${link.id}/rules`, 'GET', undefined],
    [`/links/${link.id}/rules`, 'PUT', { rules: [] }],
    [`/experiments/${exp.id}/results`, 'GET', undefined],
    [`/experiments/${exp.id}`, 'PATCH', { status: 'RUNNING' }],
    [`/qr-codes/${qr.id}`, 'PATCH', { title: 'attack' }],
    [`/campaigns/${campaign.id}`, 'PATCH', { name: 'attack' }],
    [`/folders/${folder.id}`, 'PATCH', { name: 'attack' }],
    [`/tags/${tag.id}`, 'PATCH', { name: 'attack' }],
    [`/links/${link.id}/health-history`, 'GET', undefined],
    [`/reports/${report.id}/share`, 'POST', {}],
    [`/api-keys/${key.id}`, 'PATCH', { name: 'attack' }],
    [`/webhooks/${webhook.id}/rotate`, 'POST', {}],
  ] as const) {
    const r = await other.call(path, method, body);
    check(`workspace isolation ${method} ${path.split('/')[1]}`, r.status >= 400 && r.status < 500);
  }
  for (const foreign of [{ folderId: folder.id }, { campaignId: campaign.id }, { tags: [tag.id] }])
    check(
      'foreign resource association rejected',
      (await other.call('/links', 'POST', { destination: 'https://example.com', ...foreign })).status === 422,
    );
  const foreignAnalytics = await data(other, `/analytics?linkId=${link.id}`);
  check('analytics cannot expose another workspace', foreignAnalytics.clicks === 0);
  keyed.workspace = other.workspace;
  await data(owner, `/api-keys/${key.id}`, 'PATCH', { expiresAt: null, dailyQuota: 100 });
  check('API key cannot switch workspace', (await keyed.call('/links')).status === 403);
  // Scheduled monitoring and notifications (real outbound requests).
  await data(owner, `/links/${link.id}/monitoring`, 'PUT', { enabled: true, intervalMinutes: 60 });
  sql(
    `UPDATE "HealthCheck" SET "nextCheckAt"=now()-interval '1 minute' WHERE "linkId"=${q(link.id)}; UPDATE "Link" SET "healthStatus"='UNKNOWN' WHERE id=${q(link.id)};`,
  );
  const expiring = await data(owner, '/links', 'POST', {
    title: 'Expires soon fixture',
    destination: 'https://example.com/expiry',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  });
  const scheduledCampaign = await data(owner, '/campaigns', 'POST', {
    name: 'Scheduled fixture',
    status: 'SCHEDULED',
    startsAt: new Date(Date.now() + 3600000).toISOString(),
    endsAt: new Date(Date.now() + 7200000).toISOString(),
  });
  sql(`UPDATE "Campaign" SET "startsAt"=now()-interval '1 minute' WHERE id=${q(scheduledCampaign.id)};`);
  workerJob('sweep');
  check(
    'campaign starts during sweep',
    sql(`SELECT status FROM "Campaign" WHERE id=${q(scheduledCampaign.id)};`) === 'ACTIVE',
  );
  await waitFor(
    async () => sql(`SELECT count(*) FROM "HealthCheckResult" WHERE "linkId"=${q(link.id)};`) !== '0',
    40,
  );
  check(
    'scheduled health check and summary',
    (await data(owner, '/health')).some((l: any) => l.id === link.id && l.healthResults.length > 0),
  );
  await waitFor(
    async () =>
      sql(
        `SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='Link expires soon';`,
      ) !== '0',
  );
  check('upcoming expiration notification delivered', true);
  sql(
    `UPDATE "Campaign" SET "endsAt"=now()-interval '1 second' WHERE id=${q(scheduledCampaign.id)}; UPDATE "Link" SET "expiresAt"=now()-interval '1 second' WHERE id=${q(expiring.id)};`,
  );
  workerJob('sweep');
  check(
    'campaign ends during sweep',
    sql(`SELECT status FROM "Campaign" WHERE id=${q(scheduledCampaign.id)};`) === 'COMPLETED',
  );
  check(
    'expired link transitioned',
    sql(`SELECT status FROM "Link" WHERE id=${q(expiring.id)};`) === 'EXPIRED',
  );
  await waitFor(
    async () =>
      sql(
        `SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='Link expired';`,
      ) !== '0',
  );
  check('expired notification delivered', true);
  // Retention: fixture rows outside/inside cutoff and another workspace with longer policy.
  const old = randomUUID(),
    keep = randomUUID();
  sql(
    `INSERT INTO "ClickEvent"(id,"linkId","workspaceId","visitorId",device,os,browser,"createdAt","processedAt") VALUES (${q(old)},${q(link.id)},${q(owner.workspace)},'retention','desktop','test','test',now()-interval '8 days',now()),(${q(keep)},${q(second.id)},${q(owner.workspace)},'retention','desktop','test','test',now()-interval '6 days',now());`,
  );
  workerJob('retention');
  check(
    'retention removes expired analytics only',
    sql(`SELECT count(*) FROM "ClickEvent" WHERE id=${q(old)};`) === '0' &&
      sql(`SELECT count(*) FROM "ClickEvent" WHERE id=${q(keep)};`) === '1',
  );
  check(
    'invitation expiration sweep',
    sql(
      `SELECT count(*) FROM "Invitation" WHERE "workspaceId"=${q(owner.workspace)} AND status='EXPIRED';`,
    ) === '1',
  );
  // Durable webhook history + manual retry.
  await data(owner, `/webhooks/${webhook.id}/test`, 'POST', {});
  const delivery = await waitFor(async () => {
    const w = (await data(owner, '/webhooks')).find((w: any) => w.id === webhook.id);
    return w.deliveries.find((d: any) => d.attempts > 0);
  }, 40);
  check('webhook history records an actual HTTP attempt', delivery.attempts > 0);
  check(
    'manual failed-delivery retry queued',
    (await owner.call(`/webhook-deliveries/${delivery.id}/retry`, 'POST', {})).status === 202,
  );
  check(
    'foreign webhook delivery retry denied',
    (await other.call(`/webhook-deliveries/${delivery.id}/retry`, 'POST', {})).status >= 400,
  );
  // Request secret markers must never enter structured logs.
  const marker = `secret-redaction-${randomUUID()}`;
  await fetch(`${base}/api/v1/auth/me?token=${marker}`, {
    headers: { Authorization: `Bearer ${marker}`, Cookie: `sl_session=${marker}`, 'X-CSRF-Token': marker },
  });
  const logs = execFileSync('docker', ['compose', 'logs', '--since', '30s', 'api'], { encoding: 'utf8' });
  check('structured logs redact request secrets', !logs.includes(marker));
  console.log(`${passed.length} remaining-workflow assertions passed`);
} finally {
  for (const c of [owner, other])
    await c.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
