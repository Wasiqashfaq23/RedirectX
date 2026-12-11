/** Explicit opt-in only. Requires a running local test deployment and Mailpit. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = process.env.TEST_API_URL ?? 'http://localhost:4000';
const origin = process.env.TEST_APP_ORIGIN ?? 'http://localhost:5173';
const mailpit = process.env.TEST_MAILPIT_URL ?? 'http://localhost:8025';
if (process.env.ALLOW_INTEGRATION_TESTS !== '1')
  throw new Error('Set ALLOW_INTEGRATION_TESTS=1 only against an isolated test deployment');
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Integration suite only targets a local deployment');
const suffix = randomUUID();
const password = `Test-${randomUUID()}`;
class Client {
  cookies = new Map<string, string>();
  workspace = '';
  async call(path: string, method = 'GET', body?: unknown) {
    const response = await fetch(`${base}/api/v1${path}`, {
      method,
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        'X-CSRF-Token': this.cookies.get('sl_csrf') ?? '',
        'X-Workspace-Id': this.workspace,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0];
      const index = pair.indexOf('=');
      this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    const result = await response.json();
    return { status: response.status, result };
  }
}
async function createClient(label: string) {
  const client = new Client();
  const email = `${label}-${suffix}@example.test`;
  assert.equal((await client.call('/auth/register', 'POST', { name: label, email, password })).status, 201);
  let verification = '';
  for (let i = 0; i < 30 && !verification; i++) {
    const messages = (await fetch(`${mailpit}/api/v1/messages`).then((r) => r.json())) as {
      messages: { ID: string; To: { Address: string }[] }[];
    };
    for (const message of messages.messages.filter((m) => m.To.some((t) => t.Address === email))) {
      const detail = (await fetch(`${mailpit}/api/v1/message/${message.ID}`).then((r) => r.json())) as {
        Text: string;
      };
      verification = detail.Text.match(/verify-email\?token=([A-Za-z0-9_-]+)/)?.[1] ?? '';
      if (verification) break;
    }
    if (!verification) await new Promise((r) => setTimeout(r, 1000));
  }
  assert.ok(verification, 'Verification email arrived');
  assert.equal((await client.call('/auth/verify-email', 'POST', { token: verification })).status, 200);
  const me = await client.call('/auth/me');
  client.workspace = me.result.data.memberships[0].workspace.id;
  return client;
}
const a = await createClient('alpha');
const b = await createClient('beta');
try {
  const created = await a.call('/links', 'POST', {
    destination: 'https://example.org',
    title: 'Integration link',
    oneTime: true,
  });
  assert.equal(created.status, 201);
  const link = created.result.data;
  assert.equal((await b.call(`/links/${link.id}`)).status, 404, 'Cross-workspace link access denied');
  assert.equal((await b.call(`/links/${link.id}`, 'PATCH', { title: 'Unauthorized' })).status, 404);
  const attempts = await Promise.all(
    Array.from({ length: 8 }, () => fetch(`${base}/${link.code}`, { redirect: 'manual' })),
  );
  assert.equal(attempts.filter((r) => r.status === 302).length, 1, 'Exactly one one-time redirect succeeds');
  const bad = await a.call('/links', 'POST', { destination: 'javascript:alert(1)' });
  assert.equal(bad.status, 422);
  const duplicate = await a.call('/links', 'POST', { destination: 'https://example.org', code: link.code });
  assert.equal(duplicate.status, 409);
  const withoutCsrf = await fetch(`${base}/api/v1/links`, {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      Cookie: [...a.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      'X-Workspace-Id': a.workspace,
    },
    body: JSON.stringify({ destination: 'https://example.org' }),
  });
  assert.equal(withoutCsrf.status, 403);
  const conversion = { linkId: link.id, eventKey: `test-${suffix}`, goal: 'signup' };
  assert.equal((await a.call('/conversions', 'POST', conversion)).status, 201);
  assert.equal((await a.call('/conversions', 'POST', conversion)).status, 201);
  const analytics = await a.call(`/analytics?linkId=${link.id}`);
  assert.equal(analytics.result.data.clicks, 1);
  assert.equal(analytics.result.data.conversions.count, 1);
  const settings = await a.call('/workspaces/current/settings', 'PUT', { requireApproval: true });
  assert.equal(settings.status, 200);
  const pending = await a.call('/links', 'POST', { destination: 'https://example.org' });
  assert.equal(pending.result.data.status, 'PENDING');
  assert.notEqual((await fetch(`${base}/${pending.result.data.code}`, { redirect: 'manual' })).status, 302);
  console.log(
    'Registration, verification, sessions, workspace isolation, concurrency, validation, CSRF, conversions, analytics and approval smoke checks passed.',
  );
} finally {
  for (const client of [a, b])
    await client.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
