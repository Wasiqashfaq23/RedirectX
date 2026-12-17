/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { assert, defineCase } from '../lib.js';

const P = { precondition: 'Owner session; short host localhost:4000', priority: 'P0' as const };

async function waitClickCount(
  ctx: { main: { call: (p: string) => Promise<any> } },
  id: string,
  min = 1,
) {
  for (let i = 0; i < 20; i++) {
    const got = await ctx.main.call(`/links/${id}`);
    if ((got.result.data?.clickCount ?? 0) >= min) return got.result.data.clickCount;
    await new Promise((r) => setTimeout(r, 500));
  }
  return (await ctx.main.call(`/links/${id}`)).result.data?.clickCount ?? 0;
}

export const redirects = [
  defineCase({
    ...P,
    id: 'TC-RDR-001',
    group: 'RDR',
    title: 'Active link redirects with 302 to destination',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create link, GET /{code}',
    expected: '302 with Location equal to destination',
    async run({ link, short }) {
      const created = await link({ destination: 'https://example.com/path?q=1' });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 302);
      assert.equal(r.location, 'https://example.com/path?q=1');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-002',
    group: 'RDR',
    title: 'Unknown code returns 404 without redirect',
    technique: 'Negative testing',
    type: 'Functional',
    steps: 'GET /{random-code}',
    expected: '404 and no Location header',
    async run({ short, alias }) {
      const r = await short.get(`/${alias()}`);
      assert.equal(r.status, 404);
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-003',
    group: 'RDR',
    title: 'Disabled link does not redirect',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Create link, set status DISABLED, GET /{code}',
    expected: '404/410, no Location',
    async run({ link, short, main }) {
      const created = await link();
      const patched = await main.call(`/links/${created.id}`, 'PATCH', { status: 'DISABLED' });
      assert.equal(patched.status, 200, JSON.stringify(patched.result));
      const r = await short.get(`/${created.code}`);
      assert.ok([404, 410].includes(r.status), `${r.status}`);
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-004',
    group: 'RDR',
    title: 'Scheduled future link is not yet available',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create link with startsAt one hour ahead, GET /{code}',
    expected: '425 SCHEDULED, no Location',
    async run({ link, short }) {
      const created = await link({ startsAt: new Date(Date.now() + 3600_000).toISOString() });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 425, r.body.slice(0, 200));
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-005',
    group: 'RDR',
    title: 'Expired link returns 410',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create link, set expiresAt in the past, GET /{code}',
    expected: '410 EXPIRED, no Location',
    async run({ link, short, main }) {
      const created = await link();
      const patched = await main.call(`/links/${created.id}`, 'PATCH', {
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      });
      assert.equal(patched.status, 200, JSON.stringify(patched.result));
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 410, r.body.slice(0, 200));
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-006',
    group: 'RDR',
    title: 'Link at maxClicks stops redirecting',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create link with maxClicks=1, request twice',
    expected: 'First 302, second blocked with 403/410',
    async run({ link, short }) {
      const created = await link({ maxClicks: 1 });
      const first = await short.get(`/${created.code}`);
      assert.equal(first.status, 302);
      const second = await short.get(`/${created.code}`);
      assert.ok([403, 410].includes(second.status), `${second.status} ${second.body.slice(0, 120)}`);
      assert.equal(second.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-007',
    group: 'RDR',
    title: 'One-time link permits exactly one successful redirect',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create oneTime link, request three times',
    expected: 'Exactly one 302, remaining requests blocked',
    async run({ link, short }) {
      const created = await link({ oneTime: true });
      const statuses = [];
      for (let i = 0; i < 3; i++) statuses.push((await short.get(`/${created.code}`)).status);
      assert.equal(statuses.filter((s) => s === 302).length, 1, statuses.join(','));
      assert.ok(statuses.slice(1).every((s) => s !== 302));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-008',
    group: 'RDR',
    title: 'Password-protected link serves a gate page',
    technique: 'Decision table',
    type: 'Security',
    steps: 'Create link with password, GET /{code}',
    expected: '401 HTML with password form, no redirect',
    async run({ link, short }) {
      const created = await link({ password: 'Gate-Password-123' });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 401);
      assert.ok(r.body.includes('Password'), r.body.slice(0, 160));
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-009',
    group: 'RDR',
    title: 'Wrong link password is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'Create password link, submit wrong password with challenge',
    expected: '4xx and no access cookie',
    async run({ link, short }) {
      const created = await link({ password: 'Gate-Password-123' });
      const r = await short.unlock(created.code, 'Wrong-Password-999');
      assert.ok([400, 401, 403].includes(r.status), `${r.status}`);
      const cookie = [...short.cookie.keys()].find((k) => k.startsWith('sl_link_'));
      assert.equal(cookie, undefined);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-010',
    group: 'RDR',
    title: 'Correct link password unlocks redirect',
    technique: 'Use case',
    type: 'Security',
    steps: 'Gate GET, POST unlock with correct password, GET again',
    expected: 'Unlock 303 and subsequent request 302 to destination',
    async run({ link, short }) {
      const created = await link({ password: 'Gate-Password-123', destination: 'https://example.com/unlocked' });
      const unlock = await short.unlock(created.code, 'Gate-Password-123');
      assert.equal(unlock.status, 303, `${unlock.status} ${unlock.body.slice(0, 160)}`);
      const follow = await short.get(`/${created.code}`);
      assert.equal(follow.status, 302);
      assert.equal(follow.location, 'https://example.com/unlocked');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-011',
    group: 'RDR',
    title: 'Preview-enabled link shows interstitial destination',
    technique: 'Decision table',
    type: 'Security',
    steps: 'Create preview link, GET /{code}',
    expected: '200 HTML naming destination, no immediate redirect',
    async run({ link, short }) {
      const created = await link({ preview: true, destination: 'https://example.com/preview' });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 200);
      assert.ok(r.body.includes('example.com'), r.body.slice(0, 160));
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-012',
    group: 'RDR',
    title: 'Successful redirect is recorded as a click',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create link, redirect, poll link clickCount',
    expected: 'clickCount increments asynchronously',
    async run({ link, short, main }) {
      const created = await link();
      assert.equal((await short.get(`/${created.code}`)).status, 302);
      const count = await waitClickCount({ main }, created.id, 1);
      assert.ok(count >= 1, `clickCount=${count}`);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-013',
    group: 'RDR',
    title: 'IP allowlist excludes current network',
    technique: 'Decision table',
    type: 'Security',
    steps: 'Create link with ipAllowlist 10.0.0.0/8, GET /{code}',
    expected: '403 IP_RESTRICTED, no redirect',
    async run({ link, short }) {
      const created = await link({ ipAllowlist: ['10.0.0.0/8'] });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 403, `${r.status} ${r.body.slice(0, 120)}`);
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-014',
    group: 'RDR',
    title: 'IP blocklist blocks matching network',
    technique: 'Decision table',
    type: 'Security',
    steps: 'Create link with ipBlocklist covering all IPv4, GET /{code}',
    expected: '403 and no redirect',
    async run({ link, short }) {
      const created = await link({ ipBlocklist: ['0.0.0.0/0', '::/0'] });
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 403, `${r.status}`);
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-015',
    group: 'RDR',
    title: 'Unmatched rule falls back to fallbackUrl',
    technique: 'Decision table',
    type: 'Functional',
    steps: 'Create link with fallbackUrl and a mobile-only rule, request as desktop UA',
    expected: '302 to fallbackUrl',
    async run({ link, short, main }) {
      const created = await link({
        fallbackUrl: 'https://example.org/fallback',
        destination: 'https://example.com/default',
      });
      const put = await main.call(`/links/${created.id}/rules`, 'PUT', {
        rules: [
          {
            name: 'Mobile only',
            priority: 1,
            enabled: true,
            destination: 'https://example.com/mobile',
            conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'mobile' }] },
          },
        ],
      });
      assert.equal(put.status, 200, JSON.stringify(put.result));
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 302);
      assert.equal(r.location, 'https://example.org/fallback');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-016',
    group: 'RDR',
    title: 'Redirect responses are not cacheable and leak no referrer',
    technique: 'Checklist',
    type: 'Security',
    steps: 'GET active link, inspect headers',
    expected: 'Cache-Control no-store and Referrer-Policy no-referrer',
    async run({ link, short }) {
      const created = await link();
      const r = await short.get(`/${created.code}`);
      assert.equal(r.headers.get('cache-control'), 'no-store');
      assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-017',
    group: 'RDR',
    title: 'Visitor stylesheet endpoint is served',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /_scalelink/visitor.css',
    expected: '200 CSS content',
    async run({ short }) {
      const r = await short.get('/_scalelink/visitor.css');
      assert.equal(r.status, 200);
      assert.ok(r.body.includes('{'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-018',
    group: 'RDR',
    title: 'Destination update takes effect on next redirect',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Redirect, PATCH destination, redirect again',
    expected: 'Second redirect targets updated destination (cache invalidated)',
    async run({ link, short, main }) {
      const created = await link({ destination: 'https://example.com/old' });
      assert.equal((await short.get(`/${created.code}`)).location, 'https://example.com/old');
      assert.equal(
        (await main.call(`/links/${created.id}`, 'PATCH', { destination: 'https://example.com/new' })).status,
        200,
      );
      const after = await short.get(`/${created.code}`);
      assert.equal(after.status, 302);
      assert.equal(after.location, 'https://example.com/new');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-019',
    group: 'RDR',
    title: 'Deleted link stops redirecting',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Create link, move to trash (status DELETED), GET /{code}',
    expected: '404 and no redirect',
    async run({ link, short, main }) {
      const created = await link();
      assert.equal((await main.call(`/links/${created.id}`, 'PATCH', { status: 'DELETED' })).status, 200);
      const r = await short.get(`/${created.code}`);
      assert.equal(r.status, 404, `${r.status} ${r.body.slice(0, 120)}`);
      assert.equal(r.location, null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-RDR-020',
    group: 'RDR',
    title: 'Allowed-countries gate blocks unknown region',
    technique: 'Decision table',
    type: 'Security',
    steps: 'Create link with allowedCountries [US], GET from local environment without geo header',
    expected: '403 COUNTRY_RESTRICTED or redirect only if region known allowed',
    async run({ link, short }) {
      const created = await link({ allowedCountries: ['US'] });
      const r = await short.get(`/${created.code}`);
      assert.ok(r.status === 403 || (r.status === 302 && r.location !== created.destination));
      if (r.status === 403) assert.equal(r.location, null);
    },
  }),
];
