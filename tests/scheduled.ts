/**
 * Background-job and edge-case checks. Explicit opt-in: requires the local stack, Mailpit, and `docker compose`
 * access to PostgreSQL (used only to make a report schedule due immediately instead of waiting days).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const base = 'http://localhost:4000';
const origin = 'http://localhost:5173';
const mailpit = 'http://localhost:8025';
if (process.env.ALLOW_INTEGRATION_TESTS !== '1') throw new Error('Set ALLOW_INTEGRATION_TESTS=1');
const suffix = randomUUID().slice(0, 8);
const password = `Test-${randomUUID()}`;
const email = `sched-${suffix}@example.test`;
const cookies = new Map<string, string>();
let workspace = '';
async function call(path: string, method = 'GET', body?: unknown) {
  const r = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      'X-CSRF-Token': cookies.get('sl_csrf') ?? '',
      'X-Workspace-Id': workspace,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  for (const c of r.headers.getSetCookie()) {
    const pair = c.split(';')[0];
    cookies.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1));
  }
  return { status: r.status, data: ((await r.json().catch(() => ({}))) as { data?: any }).data }; // eslint-disable-line @typescript-eslint/no-explicit-any
}
type Message = { ID: string; Subject: string; To: { Address: string }[]; Attachments: number };
async function messages(to: string): Promise<Message[]> {
  const list = (await (await fetch(`${mailpit}/api/v1/messages`)).json()) as { messages: Message[] };
  return list.messages.filter((m) => m.To.some((t) => t.Address === to));
}
async function waitFor<T>(fn: () => Promise<T | undefined>, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    const v = await fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return undefined;
}
const sql = (statement: string) =>
  execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'postgres', 'sh', '-c', 'psql -qtU "$POSTGRES_USER" "$POSTGRES_DB"'],
    {
      input: statement,
    },
  ).toString();
assert.equal((await call('/auth/register', 'POST', { name: 'Scheduler', email, password })).status, 201);
// Resend verification produces a second email.
await waitFor(async () => (await messages(email)).find((m) => /Verify/.test(m.Subject)), 20);
assert.equal((await call('/auth/resend-verification', 'POST', {})).status, 200);
const verifications = await waitFor(async () => {
  const found = (await messages(email)).filter((m) => /Verify/.test(m.Subject));
  return found.length >= 2 ? found : undefined;
}, 20);
assert.ok(verifications, 'resend verification delivers another email');
const detail = (await (await fetch(`${mailpit}/api/v1/message/${verifications[0].ID}`)).json()) as {
  Text: string;
};
const token = detail.Text.match(/token=([\w-]+)/)![1];
assert.equal((await call('/auth/verify-email', 'POST', { token })).status, 200);
workspace = (await call('/auth/me')).data.memberships[0].workspace.id;
console.log('ok resend verification');
// IP blocklist covering every address (the caller may be a Docker gateway, not loopback).
const blocked = await call('/links', 'POST', {
  destination: 'https://example.com/ip',
  ipBlocklist: ['0.0.0.0/0', '::/0'],
});
assert.equal(blocked.status, 201);
assert.equal((await fetch(`${base}/${blocked.data.code}`, { redirect: 'manual' })).status, 403);
const allowed = await call('/links', 'POST', {
  destination: 'https://example.com/ip2',
  ipAllowlist: ['203.0.113.0/24'],
});
assert.equal((await fetch(`${base}/${allowed.data.code}`, { redirect: 'manual' })).status, 403);
console.log('ok IP blocklist and allowlist');
// Scheduled email report with attachment.
const report = await call('/reports', 'POST', { name: 'Scheduled', filters: {} });
const schedule = await call(`/reports/${report.data.id}/schedules`, 'POST', {
  recipient: email,
  intervalDays: 7,
});
assert.ok([200, 201].includes(schedule.status), JSON.stringify(schedule));
sql(
  `UPDATE "ReportSchedule" SET "nextRunAt" = now() - interval '1 minute' WHERE "reportId" = '${report.data.id}';`,
);
const reportMail = await waitFor(
  async () => (await messages(email)).find((m) => /report/i.test(m.Subject) && !/Verify/.test(m.Subject)),
  90,
);
assert.ok(reportMail, 'scheduled report email delivered by the worker sweep');
console.log(`ok scheduled report email ("${reportMail.Subject}", ${reportMail.Attachments} attachment(s))`);
const next = sql(
  `SELECT "nextRunAt" > now() FROM "ReportSchedule" WHERE "reportId" = '${report.data.id}';`,
).trim();
assert.equal(next, 't', 'schedule advanced to the next interval');
console.log('ok schedule advanced');
// Logout everywhere.
assert.equal((await call('/auth/logout-all', 'POST', {})).status, 200);
assert.equal((await call('/auth/me')).status, 401);
console.log('ok logout all devices');
// Cleanup.
assert.equal((await call('/auth/login', 'POST', { email, password })).status, 200);
await call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
console.log('scheduled checks passed');
