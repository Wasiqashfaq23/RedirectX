/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
/* SQE case runner library. Executes API-level test cases and records honest per-case results. */
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createClient, Client, mailToken, origin, password as testPassword } from '../../tests/helpers.js';

export { assert, Client, origin, mailToken, createClient, testPassword };

export type Status = 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT APPLICABLE' | 'NOT EXECUTED';
export type CaseMeta = {
  id: string;
  group: string;
  title: string;
  technique: string;
  type: string;
  priority: 'P0' | 'P1' | 'P2';
  precondition: string;
  steps: string;
  expected: string;
};
export type CaseDef = CaseMeta & { run: (ctx: Ctx) => Promise<void> };
export type CaseResult = CaseMeta & {
  status: Status;
  durationMs: number;
  evidence: string;
  notes: string;
};
export type Ctx = {
  main: Client;
  editor: Client;
  viewer: Client;
  outsider: Client;
  admin: Client;
  emails: Record<string, string>;
  alias: () => string;
  link: (body?: Record<string, unknown>) => Promise<any>;
  short: ShortClient;
  adminEmail: string;
};

const results: CaseResult[] = [];
export const executed: CaseResult[] = [];

export function defineCase(def: CaseDef) {
  return def;
}

export async function record(def: CaseDef, ctx: Ctx) {
  const started = Date.now();
  let status: Status = 'PASS';
  let notes = '';
  try {
    await def.run(ctx);
  } catch (error) {
    status = 'FAIL';
    notes = error instanceof Error ? error.message : String(error);
    if (notes.length > 500) notes = notes.slice(0, 500);
  }
  const result: CaseResult = {
    ...def,
    status,
    durationMs: Date.now() - started,
    evidence: 'scripts/sqe (executed case)',
    notes,
  };
  executed.push(result);
  results.push(result);
  console.log(`${status === 'PASS' ? 'PASS' : 'FAIL'} ${def.id} ${def.title}${notes ? ` :: ${notes}` : ''}`);
  return result;
}

function csvCell(value: string) {
  return `"${String(value ?? '').replaceAll('"', '""').replaceAll('\n', ' ')}"`;
}

export function writeRegister(_path: string) {
  const header = [
    'id',
    'group',
    'title',
    'technique',
    'type',
    'priority',
    'precondition',
    'steps',
    'expected',
    'status',
    'duration_ms',
    'evidence',
    'notes',
  ];
  const lines = [header.join(',')];
  for (const r of results)
    lines.push(
      [
        r.id,
        r.group,
        r.title,
        r.technique,
        r.type,
        r.priority,
        r.precondition,
        r.steps,
        r.expected,
        r.status,
        String(r.durationMs),
        r.evidence,
        r.notes,
      ]
        .map(csvCell)
        .join(','),
    );
  return lines.join('\n') + '\n';
}

export function summarize() {
  const counts: Record<string, number> = {};
  for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
  return counts;
}

/* Minimal cookie-aware client for the rewrite/redirect host (localhost:4000 root paths). */
export class ShortClient {
  cookie = new Map<string, string>();
  private store(response: Response) {
    for (const c of response.headers.getSetCookie()) {
      const pair = c.split(';')[0];
      const i = pair.indexOf('=');
      this.cookie.set(pair.slice(0, i), pair.slice(i + 1));
    }
  }
  private header() {
    return [...this.cookie].map(([k, v]) => `${k}=${v}`).join('; ');
  }
  async get(path: string) {
    const response = await fetch(`http://localhost:4000${path}`, {
      redirect: 'manual',
      headers: { Cookie: this.header() },
    });
    this.store(response);
    const body = await response.text();
    return { status: response.status, headers: response.headers, location: response.headers.get('location'), body };
  }
  async unlock(code: string, password: string) {
    const gate = await this.get(`/${code}`);
    const challenge = gate.body.match(/name="challenge" value="([^"]+)"/)?.[1];
    if (!challenge) return { status: 0, body: gate.body, location: null as string | null, headers: gate.headers };
    const form = new URLSearchParams({ password, challenge });
    const response = await fetch(`http://localhost:4000/${code}/unlock`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        Cookie: this.header(),
        Origin: 'http://localhost:4000',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    this.store(response);
    const body = await response.text();
    return { status: response.status, headers: response.headers, location: response.headers.get('location'), body };
  }
}

let counter = 0;
export function uniqueAlias(prefix = 'sqe') {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`.slice(0, 64);
}

export async function seed(): Promise<Ctx> {
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.test';
  const adminPassword = process.env.ADMIN_PASSWORD ?? '';
  const main = await createClient('sqe-main');
  const editor = await createClient('sqe-editor');
  const viewer = await createClient('sqe-viewer');
  const outsider = await createClient('sqe-outsider');
  const alias = () => uniqueAlias();

  const invite = async (client: Client & { email: string }, role: 'EDITOR' | 'VIEWER') => {
    const created = await main.call('/workspaces/current/invitations', 'POST', {
      email: client['email'],
      role,
    });
    assert.equal(created.status, 201, `invite ${role}: ${JSON.stringify(created.result)}`);
    const tokenValue = await mailToken(client.email, 'invitation');
    const accepted = await client.call('/workspaces/invitations/respond', 'POST', {
      token: tokenValue,
      accept: true,
    });
    assert.equal(accepted.status, 200, `accept ${role}: ${JSON.stringify(accepted.result)}`);
    const me = await client.call('/auth/me');
    const membership = me.result.data.memberships.find(
      (m: any) => m.workspace.id === main.workspace,
    );
    assert.equal(membership?.role, role);
    client.workspace = main.workspace;
  };
  await invite(editor, 'EDITOR');
  await invite(viewer, 'VIEWER');

  const admin = new Client();
  const login = await admin.call('/auth/login', 'POST', { email: adminEmail, password: adminPassword });
  assert.equal(login.status, 200, `admin login: ${JSON.stringify(login.result)}`);

  const link = async (body: Record<string, unknown> = {}) => {
    const created = await main.call('/links', 'POST', {
      title: 'SQE link',
      destination: 'https://example.com',
      ...body,
    });
    assert.equal(created.status, 201, JSON.stringify(created.result));
    return created.result.data;
  };

  return {
    main,
    editor,
    viewer,
    outsider,
    admin,
    emails: { main: main['email'], editor: editor['email'], viewer: viewer['email'], outsider: outsider['email'] },
    alias,
    link,
    short: new ShortClient(),
    adminEmail,
  };
}

export async function teardown(ctx: Ctx) {
  for (const name of ['editor', 'viewer', 'outsider'] as const) {
    try {
      await ctx[name].call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    } catch {
      /* best effort */
    }
  }
  try {
    await ctx.main.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
  } catch {
    /* best effort */
  }
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function totpCode(secret: string, offset = 0) {
  const key: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of secret.replace(/=+$/, '').toUpperCase()) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      key.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const counter = Math.floor(Date.now() / 30000) + offset;
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const digest = createHmac('sha1', Buffer.from(key)).update(buf).digest();
  const pos = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[pos] & 0x7f) << 24) | (digest[pos + 1] << 16) | (digest[pos + 2] << 8) | digest[pos + 3];
  return String(code % 1_000_000).padStart(6, '0');
}
