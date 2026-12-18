/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API/CDP response envelopes are asserted at runtime. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  headers.set('Connection', 'close');
  return originalFetch(input, { ...init, headers });
};
export const base = process.env.TEST_API_URL ?? 'http://localhost:4000',
  origin = process.env.TEST_APP_ORIGIN ?? 'http://localhost:5173',
  mailpit = process.env.TEST_MAILPIT_URL ?? 'http://localhost:8025';
if (process.env.ALLOW_INTEGRATION_TESTS !== '1') throw new Error('Set ALLOW_INTEGRATION_TESTS=1');
for (const endpoint of [base, origin, mailpit]) {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(endpoint).hostname))
    throw new Error('Browser fixtures require an isolated local stack');
}
export const suffix = randomUUID().slice(0, 8),
  password = `Test-${randomUUID()}`;
type Result = { status: number; result: { data?: any; meta?: any; error?: any } };
export const passed: string[] = [];
export function check(name: string, condition: unknown, detail?: unknown) {
  assert.ok(condition, `${name}${detail === undefined ? '' : `: ${JSON.stringify(detail).slice(0, 600)}`}`);
  passed.push(name);
  console.log(`ok ${passed.length} ${name}`);
}
export class Client {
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
export async function mailToken(address: string, path: string, after = 0) {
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
export async function createClient(label: string) {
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
