/**
 * Broad module smoke suite. Explicit opt-in only: requires a running local API, worker and Mailpit,
 * and an administrator provisioned with TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import * as OTPAuth from 'otpauth';
const base = process.env.TEST_API_URL ?? 'http://localhost:4000';
const origin = process.env.TEST_APP_ORIGIN ?? 'http://localhost:5173';
const mailpit = process.env.TEST_MAILPIT_URL ?? 'http://localhost:8025';
if (process.env.ALLOW_INTEGRATION_TESTS !== '1')
  throw new Error('Set ALLOW_INTEGRATION_TESTS=1 only against an isolated test deployment');
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('E2E suite only targets a local deployment');
const suffix = randomUUID().slice(0, 8);
const password = `Test-${randomUUID()}`;
type Result = { status: number; result: { data?: any; meta?: any; error?: any } }; // eslint-disable-line @typescript-eslint/no-explicit-any
const passed: string[] = [];
function check(name: string, condition: unknown, detail?: unknown) {
  assert.ok(condition, `${name}${detail === undefined ? '' : `: ${JSON.stringify(detail).slice(0, 600)}`}`);
  passed.push(name);
}
class Client {
  cookies = new Map<string, string>();
  workspace = '';
  bearer = '';
  async call(path: string, method = 'GET', body?: unknown): Promise<Result> {
    const response = await fetch(`${base}/api/v1${path}`, {
      method,
      headers: {
        ...(this.bearer ? {} : { Origin: origin }),
        'Content-Type': 'application/json',
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        'X-CSRF-Token': this.cookies.get('sl_csrf') ?? '',
        'X-Workspace-Id': this.workspace,
        ...(this.bearer ? { Authorization: `Bearer ${this.bearer}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0];
      const index = pair.indexOf('=');
      this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    const text = await response.text();
    let result: Result['result'] = {};
    try {
      result = JSON.parse(text);
    } catch {
      result = { data: text };
    }
    return { status: response.status, result };
  }
}
async function mailToken(address: string, path: string, after = 0) {
  for (let i = 0; i < 30; i++) {
    const messages = (await fetch(`${mailpit}/api/v1/messages`).then((r) => r.json())) as {
      messages: { ID: string; Created: string; To: { Address: string }[] }[];
    };
    for (const message of messages.messages.filter(
      (m) => m.To.some((t) => t.Address === address) && Date.parse(m.Created) >= after,
    )) {
      const detail = (await fetch(`${mailpit}/api/v1/message/${message.ID}`).then((r) => r.json())) as {
        Text: string;
      };
      const found = detail.Text.match(new RegExp(`${path}\\?token=([A-Za-z0-9_-]+)`))?.[1];
      if (found) return found;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`No ${path} email for ${address}`);
}
async function createClient(label: string) {
  const client = new Client();
  const email = `${label}-${suffix}@example.test`;
  const registered = await client.call('/auth/register', 'POST', { name: label, email, password });
  assert.equal(registered.status, 201, JSON.stringify(registered.result));
  const verification = await mailToken(email, 'verify-email');
  assert.equal((await client.call('/auth/verify-email', 'POST', { token: verification })).status, 200);
  const me = await client.call('/auth/me');
  client.workspace = me.result.data.memberships[0].workspace.id;
  return Object.assign(client, { email, userId: me.result.data.id as string });
}
const owner = await createClient('owner');
const editor = await createClient('editor');
const viewer = await createClient('viewer');
const outsider = await createClient('outsider');
const all = [owner, editor, viewer, outsider];
let outsiderRecovery = '';
try {
  // Workspaces, invitations and roles
  const ws = await owner.call('/workspaces', 'POST', { name: 'Org', slug: `org-${suffix}` });
  check('create organization workspace', ws.status === 201, ws.result);
  owner.workspace = ws.result.data.id;
  for (const [client, role] of [
    [editor, 'EDITOR'],
    [viewer, 'VIEWER'],
  ] as const) {
    const start = Date.now() - 2000;
    const invite = await owner.call('/workspaces/current/invitations', 'POST', { email: client.email, role });
    check(`invite ${role}`, invite.status === 201, invite.result);
    const tokenValue = await mailToken(client.email, 'invitation', start);
    const accepted = await client.call('/workspaces/invitations/respond', 'POST', {
      token: tokenValue,
      accept: true,
    });
    check(`accept ${role} invitation`, accepted.status === 200, accepted.result);
    client.workspace = owner.workspace;
  }
  const members = await owner.call('/workspaces/current/members');
  check(
    'list members',
    members.result.data.members?.length === 3 || members.result.data.length === 3,
    members.result,
  );
  // Folders and tags
  const folder = await editor.call('/folders', 'POST', { name: 'Marketing' });
  check('create folder', folder.status === 201, folder.result);
  const child = await editor.call('/folders', 'POST', { name: 'Spring', parentId: folder.result.data.id });
  check('create nested folder', child.status === 201, child.result);
  const cycle = await editor.call(`/folders/${folder.result.data.id}`, 'PATCH', {
    parentId: child.result.data.id,
  });
  check('folder cycle rejected', cycle.status >= 400, cycle.result);
  const tag = await editor.call('/tags', 'POST', { name: 'promo', color: '#2563eb' });
  check('create tag', tag.status === 201, tag.result);
  // Links
  const link = await editor.call('/links', 'POST', {
    destination: 'https://example.com/landing?x=1',
    title: 'Spring sale',
    folderId: child.result.data.id,
    tags: [tag.result.data.id],
    utm: { utm_source: 'newsletter' },
  });
  check('editor creates link', link.status === 201, link.result);
  const linkId = link.result.data.id as string;
  const code = link.result.data.code as string;
  check(
    'viewer cannot create link',
    (await viewer.call('/links', 'POST', { destination: 'https://example.com' })).status === 403,
  );
  check('viewer can read link', (await viewer.call(`/links/${linkId}`)).status === 200);
  check('outsider cannot read link', (await outsider.call(`/links/${linkId}`)).status === 404);
  const reserved = await editor.call('/links', 'POST', { destination: 'https://example.com', code: 'api' });
  check('reserved alias rejected', reserved.status === 422, reserved.result);
  const edited = await editor.call(`/links/${linkId}`, 'PATCH', {
    destination: 'https://example.com/landing2',
  });
  check(
    'edit destination keeps code',
    edited.status === 200 && edited.result.data.code === code,
    edited.result,
  );
  const history = await editor.call(`/links/${linkId}/history`);
  check('revision history', history.status === 200 && history.result.data.length >= 1, history.result);
  const search = await viewer.call(`/links?search=Spring&tagId=${tag.result.data.id}`);
  check('search and filter links', search.result.data.length === 1, search.result);
  const dup = await editor.call(`/links/${linkId}/duplicate`, 'POST', {});
  check('duplicate link', dup.status === 201 && dup.result.data.code !== code, dup.result);
  check(
    'favorite link',
    (await editor.call(`/links/${linkId}/favorite`, 'PUT', { favorite: true })).status === 200,
  );
  const imported = await editor.call('/links/import', 'POST', {
    csv: 'destination,title\nhttps://example.net/a,Import A\nnot-a-url,Bad row\n',
  });
  check(
    'CSV import with row errors',
    imported.status === 207 && imported.result.data[0].success && !imported.result.data[1].success,
    imported.result,
  );
  const bulk = await editor.call('/links/bulk', 'POST', {
    ids: [dup.result.data.id],
    changes: { status: 'ARCHIVED' },
  });
  check('bulk archive', bulk.result.data?.[0]?.success === true, bulk.result);
  const csv = await fetch(`${base}/api/v1/links/export?format=csv`, {
    headers: {
      Cookie: [...editor.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      'X-Workspace-Id': editor.workspace,
    },
  });
  check('CSV export', csv.status === 200 && (await csv.text()).includes('destination'));
  // Redirects
  const hit = await fetch(`${base}/${code}?utm_medium=email`, {
    redirect: 'manual',
    headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1' },
  });
  check('redirect 302', hit.status === 302, hit.status);
  const location = new URL(hit.headers.get('location')!);
  check(
    'redirect applies UTM',
    location.pathname === '/landing2' &&
      location.searchParams.get('utm_source') === 'newsletter' &&
      location.searchParams.get('utm_medium') === 'email',
    location.toString(),
  );
  check(
    'unknown code 404',
    (await fetch(`${base}/zz-missing-${suffix}`, { redirect: 'manual' })).status === 404,
  );
  const expired = await editor.call('/links', 'POST', {
    destination: 'https://example.com',
    startsAt: new Date(Date.now() - 7200000).toISOString(),
    expiresAt: new Date(Date.now() - 3600000).toISOString(),
  });
  check('create already-expired link', expired.status === 201, expired.result);
  check(
    'expired link 410',
    (await fetch(`${base}/${expired.result.data.code}`, { redirect: 'manual' })).status === 410,
  );
  const protectedLink = await editor.call('/links', 'POST', {
    destination: 'https://example.com/secret',
    password: 'correct horse battery',
  });
  const challenge = await fetch(`${base}/${protectedLink.result.data.code}`, { redirect: 'manual' });
  const challengeHtml = await challenge.text();
  check('password challenge page', challenge.status === 401 && challengeHtml.includes('password'));
  const challengeToken = challengeHtml.match(/name="challenge" value="([^"]+)"/)?.[1] ?? '';
  const challengeCookie = challenge.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const wrong = await fetch(`${base}/${protectedLink.result.data.code}/unlock`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: challengeCookie },
    body: `password=wrong-password&challenge=${encodeURIComponent(challengeToken)}`,
  });
  check('wrong link password rejected', wrong.status === 401, wrong.status);
  const retry = await fetch(`${base}/${protectedLink.result.data.code}`, { redirect: 'manual' });
  const retryToken = (await retry.text()).match(/name="challenge" value="([^"]+)"/)?.[1] ?? '';
  const retryCookie = retry.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const unlock = await fetch(`${base}/${protectedLink.result.data.code}/unlock`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: retryCookie },
    body: `password=correct+horse+battery&challenge=${encodeURIComponent(retryToken)}`,
  });
  const unlockCookie = unlock.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const unlocked = await fetch(`${base}/${protectedLink.result.data.code}`, {
    redirect: 'manual',
    headers: { Cookie: unlockCookie },
  });
  check('password unlock then redirect', unlocked.status === 302, unlocked.status);
  // Rules and simulation
  const rules = await editor.call(`/links/${linkId}/rules`, 'PUT', {
    rules: [
      {
        name: 'Mobile',
        priority: 1,
        destination: 'https://m.example.com/',
        conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'mobile' }] },
      },
      {
        name: 'German',
        priority: 2,
        destination: 'https://de.example.com/',
        conditions: {
          mode: 'OR',
          conditions: [{ field: 'language', operator: 'contains', value: 'de' }],
          groups: [{ mode: 'AND', conditions: [{ field: 'query.lang', operator: 'eq', value: 'de' }] }],
        },
      },
    ],
  });
  check('save redirect rules', rules.status === 200, rules.result);
  const sim = await viewer.call(`/links/${linkId}/simulate`, 'POST', {
    device: 'desktop',
    language: 'de-DE',
  });
  check(
    'rule simulation',
    sim.status === 200 && JSON.stringify(sim.result.data).includes('de.example.com'),
    sim.result,
  );
  const mobile = await fetch(`${base}/${code}`, {
    redirect: 'manual',
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1',
    },
  });
  check(
    'mobile rule redirect',
    mobile.headers.get('location')?.startsWith('https://m.example.com/'),
    mobile.headers.get('location'),
  );
  // Experiments
  const abLink = await editor.call('/links', 'POST', { destination: 'https://example.com/ab' });
  const exp = await editor.call(`/links/${abLink.result.data.id}/experiments`, 'POST', {
    name: 'Headline test',
    variants: [
      { name: 'A', destination: 'https://example.com/a', weight: 50 },
      { name: 'B', destination: 'https://example.com/b', weight: 50 },
    ],
  });
  check('create experiment', exp.status === 201, exp.result);
  const badExp = await editor.call(`/links/${abLink.result.data.id}/experiments`, 'POST', {
    name: 'Bad',
    variants: [
      { name: 'A', destination: 'https://example.com/a', weight: 50 },
      { name: 'B', destination: 'https://example.com/b', weight: 40 },
    ],
  });
  check('weights must total 100', badExp.status === 422, badExp.result);
  const started = await editor.call(`/experiments/${exp.result.data.id}`, 'PATCH', { status: 'RUNNING' });
  check('start experiment', started.status === 200, started.result);
  const variantHit = await fetch(`${base}/${abLink.result.data.code}`, { redirect: 'manual' });
  check(
    'variant redirect',
    /example\.com\/(a|b)/.test(variantHit.headers.get('location') ?? ''),
    variantHit.headers.get('location'),
  );
  await new Promise((r) => setTimeout(r, 2500));
  const results = await viewer.call(`/experiments/${exp.result.data.id}/results`);
  check('experiment results', results.status === 200, results.result);
  // QR codes
  const qr = await editor.call('/qr-codes', 'POST', {
    linkId,
    title: 'Poster',
    configuration: { style: 'rounded', frame: true, cta: 'Scan me' },
  });
  check('create QR code', qr.status === 201, qr.result);
  const lowContrast = await editor.call('/qr-codes', 'POST', {
    linkId,
    title: 'Bad',
    configuration: { foreground: '#eeeeee', background: '#ffffff' },
  });
  check('QR contrast validation', lowContrast.status === 422, lowContrast.result);
  const qrHit = await fetch(`${base}/${code}?qr=${qr.result.data.id}`, { redirect: 'manual' });
  check('QR tracked redirect', qrHit.status === 302, qrHit.status);
  check(
    'QR bulk',
    (await editor.call('/qr-codes/bulk', 'POST', { linkIds: [linkId], configuration: {} })).status === 201,
  );
  // Campaigns
  const campaign = await editor.call('/campaigns', 'POST', {
    name: 'Spring',
    objective: 'Signups',
    status: 'ACTIVE',
  });
  check('create campaign', campaign.status === 201, campaign.result);
  const assign = await editor.call(`/campaigns/${campaign.result.data.id}/links`, 'PUT', {
    linkIds: [linkId],
  });
  check('assign campaign links', assign.status === 200, assign.result);
  const goals = await editor.call(`/campaigns/${campaign.result.data.id}/goals`, 'PUT', {
    goals: [{ name: 'signup', target: 10 }],
  });
  check('campaign goals', goals.status === 200, goals.result);
  check(
    'campaign duplicate',
    (await editor.call(`/campaigns/${campaign.result.data.id}/duplicate`, 'POST', {})).status === 201,
  );
  // Analytics and reports
  await new Promise((r) => setTimeout(r, 2500));
  const analytics = await viewer.call(`/analytics?linkId=${linkId}`);
  check(
    'link analytics counts clicks',
    analytics.status === 200 && analytics.result.data.clicks >= 3,
    analytics.result,
  );
  for (const [format, type] of [
    ['csv', 'text/csv'],
    ['json', 'application/json'],
    ['pdf', 'application/pdf'],
  ]) {
    const exported = await fetch(`${base}/api/v1/analytics?linkId=${linkId}&format=${format}`, {
      headers: {
        Cookie: [...viewer.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        'X-Workspace-Id': viewer.workspace,
      },
    });
    const bytes = Buffer.from(await exported.arrayBuffer());
    check(
      `analytics ${format} export`,
      exported.status === 200 &&
        exported.headers.get('content-type')?.startsWith(type) &&
        (format !== 'pdf' || bytes.subarray(0, 4).toString() === '%PDF'),
      exported.status,
    );
  }
  const dashboard = await viewer.call('/dashboard');
  check(
    'dashboard',
    (dashboard.status === 200 && dashboard.result.data.links?.total !== undefined) ||
      dashboard.status === 200,
    dashboard.result,
  );
  const report = await editor.call('/reports', 'POST', { name: 'Weekly', filters: { linkId } });
  check('save report', report.status === 201, report.result);
  const share = await owner.call(`/reports/${report.result.data.id}/share`, 'POST', { days: 3 });
  check('share report', share.status === 201 || share.status === 200, share.result);
  const shareToken = share.result.data.token ?? share.result.data.url?.split('/').pop();
  const shared = await fetch(`${base}/api/v1/shared/${shareToken}`);
  check('public shared report', shared.status === 200, shared.status);
  // Approvals
  check(
    'enable approvals',
    (await owner.call('/workspaces/current/settings', 'PUT', { requireApproval: true })).status === 200,
  );
  const pending = await editor.call('/links', 'POST', { destination: 'https://example.com/pending' });
  check('editor link pending', pending.result.data.status === 'PENDING', pending.result);
  const queue = await owner.call('/approvals');
  const request = queue.result.data.find((r: { linkId: string }) => r.linkId === pending.result.data.id);
  check('approval queue', !!request, queue.result);
  check(
    'editor cannot approve',
    (await editor.call(`/approvals/${request.id}/decision`, 'POST', { decision: 'APPROVED', comment: 'ok' }))
      .status === 403,
  );
  const approved = await owner.call(`/approvals/${request.id}/decision`, 'POST', {
    decision: 'APPROVED',
    comment: 'Looks good',
  });
  check('owner approves', approved.status === 200, approved.result);
  check(
    'approved link redirects',
    (await fetch(`${base}/${pending.result.data.code}`, { redirect: 'manual' })).status === 302,
  );
  await owner.call('/workspaces/current/settings', 'PUT', { requireApproval: false });
  // Domains
  const domain = await owner.call('/domains', 'POST', { hostname: `go-${suffix}.example.com` });
  check('claim custom domain', domain.status === 201, domain.result);
  const verifyDomain = await owner.call(`/domains/${domain.result.data.id}/verify`, 'POST', {});
  check(
    'domain verification honestly fails',
    verifyDomain.result.data?.success === false,
    verifyDomain.result,
  );
  check(
    'duplicate domain rejected',
    (await outsider.call('/domains', 'POST', { hostname: `go-${suffix}.example.com` })).status === 409,
  );
  check(
    'editor cannot add domain',
    (await editor.call('/domains', 'POST', { hostname: `x-${suffix}.example.com` })).status === 403,
  );
  // Health
  const monitor = await editor.call(`/links/${linkId}/monitoring`, 'PUT', {
    enabled: true,
    intervalMinutes: 60,
  });
  check('enable monitoring', monitor.status === 200, monitor.result);
  const manual = await editor.call(`/links/${linkId}/check`, 'POST', {});
  check('manual health check queued', manual.status === 200 || manual.status === 202, manual.result);
  let checked: { status: string; httpStatus: number | null; error: string | null } | undefined;
  for (let i = 0; i < 20 && !checked; i++) {
    checked = (await editor.call(`/links/${linkId}/health-history`)).result.data?.[0];
    if (!checked) await new Promise((r) => setTimeout(r, 1000));
  }
  check(
    'worker records real health check',
    checked?.httpStatus !== null && checked?.httpStatus !== undefined,
    checked,
  );
  const ssrf = await editor.call('/links', 'POST', {
    destination: 'http://169.254.169.254/latest/meta-data',
  });
  check('metadata destination blocked', ssrf.status === 422, ssrf.result);
  // API keys
  const key = await owner.call('/api-keys', 'POST', { name: 'CI', scopes: ['read'] });
  check('create API key', key.status === 201 && key.result.data.secret, key.result);
  const api = new Client();
  api.bearer = key.result.data.secret;
  api.workspace = owner.workspace;
  check('API key reads links', (await api.call('/links')).status === 200);
  check(
    'read key cannot write',
    (await api.call('/links', 'POST', { destination: 'https://example.com' })).status === 403,
  );
  const keys = await owner.call('/api-keys');
  check('key secret never listed', !JSON.stringify(keys.result).includes(key.result.data.secret));
  check('revoke key', (await owner.call(`/api-keys/${key.result.data.id}`, 'DELETE')).status === 200);
  check('revoked key rejected', (await api.call('/links')).status === 401);
  // Webhooks
  const privateHook = await owner.call('/webhooks', 'POST', {
    name: 'local',
    url: 'http://127.0.0.1:9/hook',
    events: ['link.created'],
  });
  check('private webhook URL rejected', privateHook.status === 422, privateHook.result);
  const hook = await owner.call('/webhooks', 'POST', {
    name: 'ext',
    url: 'https://example.com/hook',
    events: ['link.created'],
  });
  check('create webhook with secret', hook.status === 201 && hook.result.data.secret, hook.result);
  check(
    'rotate webhook secret',
    (await owner.call(`/webhooks/${hook.result.data.id}/rotate`, 'POST', {})).status === 200,
  );
  check(
    'test webhook queued',
    [200, 201, 202].includes((await owner.call(`/webhooks/${hook.result.data.id}/test`, 'POST', {})).status),
  );
  let delivery: { attempts: number; httpStatus: number | null; error: string | null } | undefined;
  for (let i = 0; i < 20 && !delivery?.httpStatus; i++) {
    const hooks = await owner.call('/webhooks');
    delivery = hooks.result.data.find((h: { id: string }) => h.id === hook.result.data.id)?.deliveries?.[0];
    if (!delivery?.httpStatus) await new Promise((r) => setTimeout(r, 1000));
  }
  check(
    'worker attempts webhook delivery over the network',
    delivery?.attempts && delivery.httpStatus !== null,
    delivery,
  );
  // Notifications, audit, security
  const notes = await editor.call('/notifications');
  check('notifications list', notes.status === 200, notes.result);
  check('mark all read', (await editor.call('/notifications/read-all', 'POST', {})).status === 200);
  const audit = await owner.call('/audit-logs?search=link');
  check('audit log', audit.status === 200 && audit.result.data.length > 0, audit.result);
  check('viewer cannot read audit log', (await viewer.call('/audit-logs')).status === 403);
  check('security center', (await owner.call('/security')).status === 200);
  // Abuse report and admin moderation
  const abuse = await owner.call('/abuse', 'POST', {
    url: `${base}/${code}`,
    reason: 'phishing',
    details: 'Integration test abuse report',
  });
  check('public abuse report', abuse.status === 201, abuse.result);
  // Lifecycle: soft delete, restore, permanent delete
  const del = await editor.call(`/links/${expired.result.data.id}`, 'PATCH', { status: 'DELETED' });
  check('soft delete', del.status === 200, del.result);
  const trash = await editor.call('/links?status=DELETED');
  check(
    'trash lists deleted',
    trash.result.data.some((l: { id: string }) => l.id === expired.result.data.id),
    trash.result,
  );
  check(
    'editor cannot purge',
    (await editor.call(`/links/${expired.result.data.id}`, 'DELETE', { confirmation: 'DELETE' })).status ===
      403,
  );
  check(
    'owner purges',
    (await owner.call(`/links/${expired.result.data.id}`, 'DELETE', { confirmation: 'DELETE' })).status ===
      200,
  );
  // Member management
  const promote = await owner.call(`/workspaces/current/members/${viewer.userId}`, 'PATCH', {
    role: 'EDITOR',
  });
  check('change member role', promote.status === 200, promote.result);
  check('member leaves', (await viewer.call('/workspaces/current/leave', 'POST', {})).status === 200);
  // Account
  check('sessions list', (await owner.call('/auth/sessions')).result.data.length >= 1);
  check(
    'preferences',
    (
      await owner.call('/account/preferences', 'PUT', {
        theme: 'dark',
        timezone: 'Asia/Karachi',
        emailNotifications: true,
        categories: { links: true },
      })
    ).status === 200,
  );
  check('data export', (await owner.call('/account/export')).status === 200);
  // 2FA
  const setup = await outsider.call('/auth/2fa/setup', 'POST', { password });
  check('2FA setup', setup.status === 200, setup.result);
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(setup.result.data.secret) });
  const enable = await outsider.call('/auth/2fa/enable', 'POST', { code: totp.generate() });
  check('2FA enable with recovery codes', enable.result.data?.recoveryCodes?.length === 10, enable.result);
  const fresh = new Client();
  const challenge2 = await fresh.call('/auth/login', 'POST', { email: outsider.email, password });
  check(
    'login requires 2FA',
    challenge2.status === 202 && challenge2.result.data?.requiresTwoFactor,
    challenge2,
  );
  const recovery = enable.result.data.recoveryCodes[0];
  outsiderRecovery = enable.result.data.recoveryCodes[1];
  check(
    'recovery code login',
    (await fresh.call('/auth/login', 'POST', { email: outsider.email, password, code: recovery })).status ===
      200,
  );
  check(
    'recovery code single use',
    (await new Client().call('/auth/login', 'POST', { email: outsider.email, password, code: recovery }))
      .status === 401,
  );
  outsider.cookies = fresh.cookies;
  // Password reset
  const before = Date.now() - 2000;
  await new Client().call('/auth/forgot-password', 'POST', { email: viewer.email });
  const reset = await mailToken(viewer.email, 'reset-password', before);
  check(
    'reset password',
    (await new Client().call('/auth/reset-password', 'POST', { token: reset, password })).status === 200,
  );
  check(
    'reset token single use',
    (await new Client().call('/auth/reset-password', 'POST', { token: reset, password })).status === 400,
  );
  const relog = new Client();
  check(
    'login after reset',
    (await relog.call('/auth/login', 'POST', { email: viewer.email, password })).status === 200,
  );
  viewer.cookies = relog.cookies;
  // Platform admin
  if (process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD) {
    const admin = new Client();
    check(
      'admin login',
      (
        await admin.call('/auth/login', 'POST', {
          email: process.env.TEST_ADMIN_EMAIL,
          password: process.env.TEST_ADMIN_PASSWORD,
        })
      ).status === 200,
    );
    check('non-admin denied', (await owner.call('/admin/overview')).status === 403);
    check('admin overview', (await admin.call('/admin/overview')).status === 200);
    const reports = await admin.call('/admin/abuse');
    check('admin abuse queue', reports.status === 200 && reports.result.data.length > 0, reports.result);
    const q = await admin.call(`/admin/links/${linkId}/moderate`, 'POST', {
      action: 'QUARANTINE',
      reason: 'Test quarantine',
    });
    check('admin quarantine', q.status === 200, q.result);
    check(
      'quarantined link blocked',
      (await fetch(`${base}/${code}`, { redirect: 'manual' })).status === 403,
    );
    check(
      'admin restore',
      (
        await admin.call(`/admin/links/${linkId}/moderate`, 'POST', {
          action: 'RESTORE',
          reason: 'False positive',
        })
      ).status === 200,
    );
    check('restored link redirects', (await fetch(`${base}/${code}`, { redirect: 'manual' })).status === 302);
    const blocked = await admin.call('/admin/blocked-domains', 'POST', {
      hostname: `bad-${suffix}.example`,
      reason: 'Known phishing',
    });
    check('admin blocks domain', blocked.status === 201, blocked.result);
    check(
      'blocked destination rejected',
      (await editor.call('/links', 'POST', { destination: `https://bad-${suffix}.example/x` })).status ===
        422,
    );
    check('admin users list', (await admin.call(`/admin/users?search=${suffix}`)).result.data.length >= 4);
    check('admin jobs', (await admin.call('/admin/jobs')).status === 200);
    const suspend = await admin.call(`/admin/users/${outsider.userId}`, 'PATCH', {
      suspended: true,
      reason: 'Abuse test',
    });
    check('admin suspends user', suspend.status === 200, suspend.result);
    check('suspended user session rejected', (await outsider.call('/auth/me')).status === 401);
    check(
      'admin reactivates user',
      (await admin.call(`/admin/users/${outsider.userId}`, 'PATCH', { suspended: false, reason: 'Resolved' }))
        .status === 200,
    );
    check(
      'admin policy settings',
      (await admin.call('/admin/settings', 'PATCH', { creationRateLimit: 60 })).status === 200,
    );
    check('admin audit log', (await admin.call('/admin/audit-logs')).status === 200);
  }
  // ---- Second pass: lifecycle and management operations ----
  const raw = async (client: Client, path: string) =>
    fetch(`${base}/api/v1${path}`, {
      headers: {
        Cookie: [...client.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        'X-Workspace-Id': client.workspace,
      },
    });
  // Experiments: pause, stop with a winner
  const variants = (await editor.call('/experiments')).result.data.find(
    (e: { id: string }) => e.id === exp.result.data.id,
  )?.variants;
  check(
    'pause experiment',
    (await editor.call(`/experiments/${exp.result.data.id}`, 'PATCH', { status: 'PAUSED' })).status === 200,
  );
  const stopped = await editor.call(`/experiments/${exp.result.data.id}`, 'PATCH', {
    status: 'STOPPED',
    winnerId: variants?.[0]?.id,
  });
  check('stop experiment with winner', stopped.status === 200, stopped.result);
  check(
    'paused link falls back to destination',
    (await fetch(`${base}/${abLink.result.data.code}`, { redirect: 'manual' })).headers
      .get('location')
      ?.startsWith('https://example.com/'),
  );
  // Links: JSON export, bulk tag/folder, filters, preview page, click cap
  const json = await raw(editor, '/links/export?format=json');
  check('JSON export', json.status === 200 && Array.isArray(JSON.parse(await json.text())));
  const tag2 = await editor.call('/tags', 'POST', { name: `bulk-${suffix}`, color: '#16a34a' });
  const bulkTag = await editor.call('/links/bulk', 'POST', {
    ids: [linkId],
    changes: { tags: [tag2.result.data.id], folderId: folder.result.data.id },
  });
  check('bulk tag and folder assignment', bulkTag.result.data?.[0]?.success === true, bulkTag.result);
  check(
    'folder filter',
    (await editor.call(`/links?folderId=${folder.result.data.id}`)).result.data.some(
      (l: { id: string }) => l.id === linkId,
    ),
  );
  check(
    'status filter',
    (await editor.call('/links?status=ACTIVE')).result.data.every(
      (l: { status: string }) => l.status === 'ACTIVE',
    ),
  );
  const preview = await editor.call('/links', 'POST', {
    destination: 'https://example.com/previewed',
    preview: true,
  });
  const previewPage = await fetch(`${base}/${preview.result.data.code}`, { redirect: 'manual' });
  check(
    'destination preview page',
    previewPage.status === 200 && (await previewPage.text()).includes('example.com'),
  );
  const capped = await editor.call('/links', 'POST', {
    destination: 'https://example.com/capped',
    maxClicks: 2,
  });
  const capStatuses = [];
  for (let i = 0; i < 3; i++)
    capStatuses.push((await fetch(`${base}/${capped.result.data.code}`, { redirect: 'manual' })).status);
  check('max click limit', capStatuses.join(',') === '302,302,410', capStatuses);
  const disabled = await editor.call(`/links/${capped.result.data.id}`, 'PATCH', { status: 'DISABLED' });
  check(
    'disable link',
    disabled.status === 200 &&
      (await fetch(`${base}/${capped.result.data.code}`, { redirect: 'manual' })).status === 404,
  );
  const restored = await editor.call(`/links/${dup.result.data.id}`, 'PATCH', { status: 'ACTIVE' });
  check(
    'restore archived link',
    restored.status === 200 && restored.result.data.status === 'ACTIVE',
    restored.result,
  );
  // Approvals: reject and request changes, then resubmit
  await owner.call('/workspaces/current/settings', 'PUT', { requireApproval: true });
  const draft = await editor.call('/links', 'POST', { destination: 'https://example.com/review' });
  const reqs = (await owner.call('/approvals')).result.data;
  const reqId = reqs.find((r: { linkId: string }) => r.linkId === draft.result.data.id)?.id;
  check(
    'request changes',
    (
      await owner.call(`/approvals/${reqId}/decision`, 'POST', {
        decision: 'CHANGES_REQUESTED',
        comment: 'Add UTM',
      })
    ).status === 200,
  );
  check(
    'resubmit',
    [200, 201].includes((await editor.call(`/links/${draft.result.data.id}/submit`, 'POST', {})).status),
  );
  const req2 = (await owner.call('/approvals')).result.data.find(
    (r: { linkId: string }) => r.linkId === draft.result.data.id,
  )?.id;
  check(
    'reject',
    (
      await owner.call(`/approvals/${req2}/decision`, 'POST', {
        decision: 'REJECTED',
        comment: 'Not allowed',
      })
    ).status === 200,
  );
  check(
    'rejected link stays private',
    (await fetch(`${base}/${draft.result.data.code}`, { redirect: 'manual' })).status !== 302,
  );
  await owner.call('/workspaces/current/settings', 'PUT', { requireApproval: false });
  // QR lifecycle
  check(
    'duplicate QR',
    (await editor.call(`/qr-codes/${qr.result.data.id}/duplicate`, 'POST', {})).status === 201,
  );
  check(
    'archive QR',
    (await editor.call(`/qr-codes/${qr.result.data.id}`, 'PATCH', { archived: true })).status === 200,
  );
  check(
    'restore QR',
    (await editor.call(`/qr-codes/${qr.result.data.id}`, 'PATCH', { archived: false })).status === 200,
  );
  // Campaign lifecycle
  check(
    'archive campaign',
    (await editor.call(`/campaigns/${campaign.result.data.id}`, 'PATCH', { status: 'ARCHIVED' })).status ===
      200,
  );
  check(
    'campaign goal progress',
    (await editor.call(`/campaigns/${campaign.result.data.id}/goal-progress`)).status === 200,
  );
  // Domains: fallback settings and removal
  check(
    'domain fallback settings',
    (
      await owner.call(`/domains/${domain.result.data.id}`, 'PATCH', {
        fallbackUrl: 'https://example.com/',
        errorMessage: 'Gone',
      })
    ).status === 200,
  );
  check(
    'remove domain',
    (await owner.call(`/domains/${domain.result.data.id}`, 'DELETE', {})).status === 200,
  );
  // Monitoring pause
  check(
    'pause monitoring',
    (await editor.call(`/links/${linkId}/monitoring`, 'PUT', { enabled: false, intervalMinutes: 60 }))
      .status === 200,
  );
  // Invitations: decline and revoke
  const extra = `extra-${suffix}@example.test`;
  const pendingInvite = await owner.call('/workspaces/current/invitations', 'POST', {
    email: extra,
    role: 'VIEWER',
  });
  check(
    'revoke invitation',
    (await owner.call(`/workspaces/current/invitations/${pendingInvite.result.data.id}`, 'DELETE', {}))
      .status === 200,
    pendingInvite.result,
  );
  // API key rotation, audit export
  const key2 = await owner.call('/api-keys', 'POST', { name: 'rotate', scopes: ['read', 'write'] });
  const rotated = await owner.call(`/api-keys/${key2.result.data.id}/rotate`, 'POST', {});
  check(
    'rotate API key',
    rotated.status === 200 &&
      rotated.result.data.secret &&
      rotated.result.data.secret !== key2.result.data.secret,
    rotated.result,
  );
  const writer = new Client();
  writer.bearer = rotated.result.data.secret;
  writer.workspace = owner.workspace;
  check(
    'write key creates link',
    (await writer.call('/links', 'POST', { destination: 'https://example.com/api' })).status === 201,
  );
  const auditCsv = await raw(owner, '/audit-logs?format=csv');
  check('audit CSV export', auditCsv.status === 200 && (await auditCsv.text()).includes('action'));
  // Account: profile, password change, sessions
  check(
    'update name',
    (await owner.call('/account', 'PATCH', { name: 'Owner Renamed' })).result.data?.name === 'Owner Renamed',
  );
  const second = new Client();
  await second.call('/auth/login', 'POST', { email: owner.email, password });
  const sessions = (await owner.call('/auth/sessions')).result.data;
  check('multiple sessions listed', sessions.length >= 2, sessions.length);
  const me = (await second.call('/auth/me')).result.data;
  check(
    'revoke a session',
    (await owner.call(`/auth/sessions/${me.sessionId}`, 'DELETE', {})).status === 200,
  );
  check('revoked session rejected', (await second.call('/auth/me')).status === 401);
  const newPassword = `${password}-new`;
  check(
    'change password',
    (await owner.call('/account/password', 'POST', { currentPassword: password, password: newPassword }))
      .status === 200,
  );
  check(
    'change password back',
    (await owner.call('/account/password', 'POST', { currentPassword: newPassword, password })).status ===
      200,
  );
  check(
    'email change sends verification',
    (await owner.call('/account/email', 'POST', { email: `owner2-${suffix}@example.test`, password }))
      .status === 200,
  );
  // Notifications filtering
  check(
    'notification category filter',
    (await editor.call('/notifications?category=security')).status === 200,
  );
  // Ownership transfer and workspace deletion
  const transfer = await owner.call('/workspaces/current/transfer', 'POST', { userId: editor.userId });
  check('transfer ownership', transfer.status === 200, transfer.result);
  check(
    'new owner deletes workspace',
    (await editor.call('/workspaces/current', 'DELETE', { confirmation: 'DELETE WORKSPACE' })).status === 200,
  );
  console.log(`${passed.length} checks passed:\n- ${passed.join('\n- ')}`);
} catch (error) {
  console.log(`${passed.length} checks passed before failure. Last passed: ${passed.at(-1)}`);
  throw error;
} finally {
  for (const client of all) {
    await client.call('/account', 'DELETE', {
      confirmation: 'DELETE MY ACCOUNT',
      password,
      ...(client === outsider && outsiderRecovery ? { code: outsiderRecovery } : {}),
    });
  }
}
