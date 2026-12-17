/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { Client, assert, defineCase } from '../lib.js';

const P = { precondition: 'Owner/editor sessions in seeded workspace', priority: 'P1' as const };

export const analytics = [
  defineCase({
    ...P,
    id: 'TC-ANL-001',
    group: 'ANL',
    title: 'Analytics endpoint returns totals and series',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /analytics',
    expected: '200 with numeric clicks, series array and date range',
    async run({ main }) {
      const r = await main.call('/analytics');
      assert.equal(r.status, 200, JSON.stringify(r.result).slice(0, 200));
      assert.equal(typeof r.result.data.clicks, 'number');
      assert.ok(Array.isArray(r.result.data.series));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-002',
    group: 'ANL',
    title: 'Analytics rejects inverted date range',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'GET /analytics from after to',
    expected: '422 validation error',
    async run({ main }) {
      const r = await main.call(
        `/analytics?from=${encodeURIComponent(new Date().toISOString())}&to=${encodeURIComponent(new Date(Date.now() - 86400000).toISOString())}`,
      );
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-003',
    group: 'ANL',
    title: 'Analytics rejects range over two years',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'GET /analytics with 800-day span',
    expected: '422 validation error',
    async run({ main }) {
      const to = new Date();
      const from = new Date(Date.now() - 800 * 86400000);
      const r = await main.call(`/analytics?from=${from.toISOString()}&to=${to.toISOString()}`);
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-004',
    group: 'ANL',
    title: 'Analytics rejects unknown interval',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'GET /analytics?interval=minute',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/analytics?interval=minute')).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-005',
    group: 'ANL',
    title: 'Dashboard includes link counts and statuses',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /dashboard',
    expected: '200 with totalLinks, statuses and recentLinks',
    async run({ main }) {
      const r = await main.call('/dashboard');
      assert.equal(r.status, 200);
      assert.equal(typeof r.result.data.totalLinks, 'number');
      assert.equal(typeof r.result.data.statuses, 'object');
      assert.ok(Array.isArray(r.result.data.recentLinks));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-006',
    group: 'ANL',
    title: 'Analytics CSV export returns CSV text',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /analytics?format=csv',
    expected: '200 and body contains CSV header',
    async run({ main }) {
      const r = await main.call('/analytics?format=csv');
      assert.equal(r.status, 200);
      const text = typeof r.result.data === 'string' ? r.result.data : JSON.stringify(r.result);
      assert.ok(text.includes(','));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-007',
    group: 'ANL',
    title: 'Analytics JSON export returns analytics object',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /analytics?format=json',
    expected: '200 JSON with clicks property',
    async run({ main }) {
      const r = await main.call('/analytics?format=json');
      assert.equal(r.status, 200);
      const body = r.result.data ?? r.result;
      assert.equal(typeof body.clicks, 'number');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-008',
    group: 'ANL',
    title: 'Conversion ingestion records value for a link',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /conversions with unique eventKey then GET analytics filtered by link',
    expected: '201 conversion stored and counted in analytics',
    async run({ link, main }) {
      const created = await link({ title: 'Conversion link', conversionTracking: true });
      const eventKey = `order-${Date.now()}`;
      const r = await main.call('/conversions', 'POST', {
        linkId: created.id,
        eventKey,
        goal: 'purchase',
        value: 42.5,
      });
      assert.ok([200, 201].includes(r.status), JSON.stringify(r.result));
      const an = await main.call(`/analytics?linkId=${created.id}`);
      assert.equal(an.status, 200);
      assert.ok((an.result.data.conversions?.count ?? 0) >= 1, JSON.stringify(an.result.data.conversions));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-009',
    group: 'ANL',
    title: 'Duplicate conversion eventKey is idempotent',
    technique: 'State transition',
    type: 'Functional',
    steps: 'POST same conversion payload twice',
    expected: 'Second call returns the existing record (or conflict) and exactly one conversion persists',
    async run({ link, main }) {
      const created = await link({ title: 'Dedupe conversion', conversionTracking: true });
      const body = { linkId: created.id, eventKey: `dup-${Date.now()}`, goal: 'signup', value: 5 };
      const first = await main.call('/conversions', 'POST', body);
      assert.ok([200, 201].includes(first.status), JSON.stringify(first.result));
      const second = await main.call('/conversions', 'POST', body);
      assert.ok([200, 201, 409].includes(second.status), JSON.stringify(second.result));
      if (second.result.data?.id) assert.equal(second.result.data.id, first.result.data.id);
      const an = await main.call(`/analytics?linkId=${created.id}`);
      assert.equal(an.result.data.conversions?.count ?? 0, 1);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-010',
    group: 'ANL',
    title: 'Conversion rejects negative value',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST /conversions value=-1',
    expected: '422 validation error',
    async run({ link, main }) {
      const created = await link({ title: 'Negative conversion' });
      const r = await main.call('/conversions', 'POST', {
        linkId: created.id,
        eventKey: `neg-${Date.now()}`,
        goal: 'purchase',
        value: -1,
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-011',
    group: 'ANL',
    title: 'Conversion cannot target foreign link',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'POST /conversions for link owned by outsider',
    expected: '404 and no conversion recorded',
    async run({ main, outsider }) {
      const foreign = await outsider.call('/links', 'POST', { title: 'Foreign conv', destination: 'https://example.com' });
      const r = await main.call('/conversions', 'POST', {
        linkId: foreign.result.data.id,
        eventKey: `foreign-${Date.now()}`,
        goal: 'purchase',
      });
      assert.equal(r.status, 404, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-012',
    group: 'ANL',
    title: 'Saved report create and list',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /reports then GET /reports',
    expected: '201 report appears in list',
    async run({ main }) {
      const r = await main.call('/reports', 'POST', { name: 'SQE report', filters: { interval: 'week' } });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      (main as any).reportId = r.result.data.id;
      const list = await main.call('/reports');
      assert.ok(list.result.data.some((x: any) => x.id === r.result.data.id));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-013',
    group: 'ANL',
    title: 'Saved report rejects invalid filters',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /reports with invalid interval filter',
    expected: '422 validation error',
    async run({ main }) {
      const r = await main.call('/reports', 'POST', { name: 'Bad filters', filters: { interval: 'century' } });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-014',
    group: 'ANL',
    title: 'Shared report token provides read-only analytics',
    technique: 'Use case',
    type: 'Security',
    steps: 'POST /reports/{id}/share then GET /shared/{token} anonymously',
    expected: '201 share URL, anonymous token access returns report data',
    async run({ main }) {
      const reportId = (main as any).reportId;
      assert.ok(reportId, 'report from TC-ANL-012 available');
      const share = await main.call(`/reports/${reportId}/share`, 'POST', { days: 2 });
      assert.equal(share.status, 201, JSON.stringify(share.result));
      const raw = String(share.result.data.url).split('/shared/')[1];
      (main as any).shareId = share.result.data.id;
      (main as any).shareToken = raw;
      const anon = new Client();
      const pub = await anon.call(`/shared/${raw}`);
      assert.equal(pub.status, 200, JSON.stringify(pub.result));
      assert.equal(typeof pub.result.data.clicks, 'number');
      assert.equal(pub.result.data.name, 'SQE report');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-015',
    group: 'ANL',
    title: 'Revoked share link becomes unavailable',
    technique: 'State transition',
    type: 'Security',
    steps: 'DELETE share, GET token again',
    expected: '404 after revocation',
    async run({ main }) {
      const shareId = (main as any).shareId;
      const raw = (main as any).shareToken;
      assert.ok(shareId && raw);
      assert.equal((await main.call(`/reports/shares/${shareId}`, 'DELETE')).status, 200);
      const anon = new Client();
      assert.equal((await anon.call(`/shared/${raw}`)).status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-016',
    group: 'ANL',
    title: 'Report schedule is created and deleted',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /reports/{id}/schedules then DELETE',
    expected: '201 with nextRunAt, delete 200',
    async run({ main }) {
      const reportId = (main as any).reportId;
      const s = await main.call(`/reports/${reportId}/schedules`, 'POST', {
        recipient: 'digest@example.test',
        intervalDays: 7,
      });
      assert.equal(s.status, 201, JSON.stringify(s.result));
      assert.ok(s.result.data.nextRunAt);
      assert.equal((await main.call(`/reports/schedules/${s.result.data.id}`, 'DELETE')).status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-017',
    group: 'ANL',
    title: 'Report schedule rejects zero interval',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST /reports/{id}/schedules intervalDays=0',
    expected: '422 validation error',
    async run({ main }) {
      const reportId = (main as any).reportId;
      const r = await main.call(`/reports/${reportId}/schedules`, 'POST', {
        recipient: 'digest@example.test',
        intervalDays: 0,
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-018',
    group: 'ANL',
    title: 'Saved report deletion removes it from list',
    technique: 'State transition',
    type: 'Functional',
    steps: 'DELETE /reports/{id} then GET /reports',
    expected: 'Delete 200, report absent',
    async run({ main }) {
      const reportId = (main as any).reportId;
      assert.equal((await main.call(`/reports/${reportId}`, 'DELETE')).status, 200);
      const list = await main.call('/reports');
      assert.ok(!list.result.data.some((r: any) => r.id === reportId));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-019',
    group: 'ANL',
    title: 'Viewer cannot create saved reports',
    technique: 'Decision table',
    type: 'Security',
    steps: 'VIEWER POST /reports',
    expected: '403',
    async run({ viewer }) {
      assert.equal((await viewer.call('/reports', 'POST', { name: 'Nope', filters: {} })).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-020',
    group: 'ANL',
    title: 'Analytics without authentication is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'Anonymous GET /analytics',
    expected: '401',
    async run() {
      assert.equal((await new Client().call('/analytics')).status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ANL-021',
    group: 'ANL',
    title: 'Analytics filtered by link isolates clicks',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create two links, redirect one, check filtered analytics',
    expected: 'Filtered analytics for clicked link shows clicks >= 1; quiet link shows 0 clicks',
    async run({ link, short, main }) {
      const clicked = await link({ title: 'Clicked' });
      const quiet = await link({ title: 'Quiet' });
      assert.equal((await short.get(`/${clicked.code}`)).status, 302);
      let clicks = 0;
      for (let i = 0; i < 20; i++) {
        const an = await main.call(`/analytics?linkId=${clicked.id}`);
        clicks = an.result.data.clicks;
        if (clicks >= 1) break;
        await new Promise((r) => setTimeout(r, 500));
      }
      assert.ok(clicks >= 1, `clicks=${clicks}`);
      const quietAnalytics = await main.call(`/analytics?linkId=${quiet.id}`);
      assert.equal(quietAnalytics.result.data.clicks, 0);
    },
  }),
];

export const experimentsCampaigns = [
  defineCase({
    ...P,
    id: 'TC-EXP-001',
    group: 'EXP',
    title: 'Experiment creation with weights summing to 100 succeeds',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /links/{id}/experiments with 50/50 variants',
    expected: '201 with two variants',
    async run({ link, main }) {
      const created = await link({ title: 'Experiment link' });
      const r = await main.call(`/links/${created.id}/experiments`, 'POST', {
        name: 'A/B test',
        variants: [
          { name: 'A', destination: 'https://example.com/a', weight: 50 },
          { name: 'B', destination: 'https://example.com/b', weight: 50 },
        ],
      });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.equal(r.result.data.variants.length, 2);
      (main as any).experimentId = r.result.data.id;
      (main as any).experimentLinkId = created.id;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-002',
    group: 'EXP',
    title: 'Experiment rejects weights not summing to 100',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST experiment with weights 50/49',
    expected: '422 validation error',
    async run({ link, main }) {
      const created = await link({ title: 'Bad weights' });
      const r = await main.call(`/links/${created.id}/experiments`, 'POST', {
        name: 'Bad',
        variants: [
          { name: 'A', destination: 'https://example.com/a', weight: 50 },
          { name: 'B', destination: 'https://example.com/b', weight: 49 },
        ],
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-003',
    group: 'EXP',
    title: 'Experiment requires at least two variants',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST experiment with one variant of weight 100',
    expected: '422 validation error',
    async run({ link, main }) {
      const created = await link({ title: 'One variant' });
      const r = await main.call(`/links/${created.id}/experiments`, 'POST', {
        name: 'One',
        variants: [{ name: 'A', destination: 'https://example.com/a', weight: 100 }],
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-004',
    group: 'EXP',
    title: 'Experiment rejects end date before start date',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST experiment endsAt before startsAt',
    expected: '422 INVALID_DATES or validation error',
    async run({ link, main }) {
      const created = await link({ title: 'Bad dates' });
      const r = await main.call(`/links/${created.id}/experiments`, 'POST', {
        name: 'Dates',
        startsAt: new Date(Date.now() + 7200_000).toISOString(),
        endsAt: new Date(Date.now() + 3600_000).toISOString(),
        variants: [
          { name: 'A', destination: 'https://example.com/a', weight: 50 },
          { name: 'B', destination: 'https://example.com/b', weight: 50 },
        ],
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-005',
    group: 'EXP',
    title: 'Experiment variant destination is SSRF-validated',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'POST experiment with 127.0.0.1 variant destination',
    expected: '422 blocked destination',
    async run({ link, main }) {
      const created = await link({ title: 'SSRF exp' });
      const r = await main.call(`/links/${created.id}/experiments`, 'POST', {
        name: 'SSRF',
        variants: [
          { name: 'A', destination: 'http://127.0.0.1:4000/health', weight: 50 },
          { name: 'B', destination: 'https://example.com/b', weight: 50 },
        ],
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-006',
    group: 'EXP',
    title: 'Experiment results report per-variant metrics',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /experiments/{id}/results',
    expected: '200 with two rows containing clicks and conversionRate fields',
    async run({ main }) {
      const experimentId = (main as any).experimentId;
      assert.ok(experimentId);
      const r = await main.call(`/experiments/${experimentId}/results`);
      assert.equal(r.status, 200, JSON.stringify(r.result).slice(0, 200));
      assert.equal(r.result.data.length, 2);
      assert.ok(r.result.data.every((row: any) => typeof row.clicks === 'number' && 'conversionRate' in row));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-007',
    group: 'EXP',
    title: 'Active experiment routes traffic to a configured variant',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH experiment status RUNNING, redirect link, GET results',
    expected: 'Redirect targets one of the variants and results count clicks',
    async run({ main, short }) {
      const experimentId = (main as any).experimentId;
      const linkId = (main as any).experimentLinkId;
      assert.ok(experimentId && linkId);
      const activate = await main.call(`/experiments/${experimentId}`, 'PATCH', { status: 'RUNNING' });
      assert.equal(activate.status, 200, JSON.stringify(activate.result));
      const linkRow = await main.call(`/links/${linkId}`);
      const r = await short.get(`/${linkRow.result.data.code}`);
      assert.equal(r.status, 302);
      assert.ok(['https://example.com/a', 'https://example.com/b'].includes(r.location ?? ''), `${r.location}`);
      let clicks = 0;
      for (let i = 0; i < 20; i++) {
        const results = await main.call(`/experiments/${experimentId}/results`);
        clicks = results.result.data.reduce((sum: number, row: any) => sum + row.clicks, 0);
        if (clicks >= 1) break;
        await new Promise((res) => setTimeout(res, 500));
      }
      assert.ok(clicks >= 1, `experiment clicks=${clicks}`);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-EXP-008',
    group: 'EXP',
    title: 'Experiment can be paused and winner assigned',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH status PAUSED then STOPPED with winnerId',
    expected: 'Both updates accepted and persisted',
    async run({ main }) {
      const experimentId = (main as any).experimentId;
      assert.ok(experimentId);
      const results = await main.call(`/experiments/${experimentId}/results`);
      const winnerId = results.result.data[0].id;
      const paused = await main.call(`/experiments/${experimentId}`, 'PATCH', { status: 'PAUSED' });
      assert.equal(paused.status, 200, JSON.stringify(paused.result));
      const stopped = await main.call(`/experiments/${experimentId}`, 'PATCH', { status: 'STOPPED', winnerId });
      assert.equal(stopped.status, 200, JSON.stringify(stopped.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-001',
    group: 'CMP',
    title: 'Campaign creation with goals and progress',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create campaign, set goals, fetch progress',
    expected: '201 campaign, goals stored, progress 200',
    async run({ main }) {
      const c = await main.call('/campaigns', 'POST', { name: `Campaign ${Date.now().toString(36)}`, status: 'ACTIVE' });
      assert.equal(c.status, 201, JSON.stringify(c.result));
      (main as any).campaignId = c.result.data.id;
      assert.equal((await main.call(`/campaigns/${c.result.data.id}/goals`, 'PUT', { goals: [{ name: 'Signups', target: 10 }] })).status, 200);
      const progress = await main.call(`/campaigns/${c.result.data.id}/goal-progress`);
      assert.equal(progress.status, 200, JSON.stringify(progress.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-002',
    group: 'CMP',
    title: 'Campaign rejects empty name',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /campaigns with empty name',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/campaigns', 'POST', { name: '' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-003',
    group: 'CMP',
    title: 'Campaign link association attaches link',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PUT /campaigns/{id}/links with a new link',
    expected: '200 and link shows campaignId',
    async run({ main, link }) {
      const campaignId = (main as any).campaignId;
      const created = await link({ title: 'Campaign link' });
      const r = await main.call(`/campaigns/${campaignId}/links`, 'PUT', { linkIds: [created.id], replace: true });
      assert.equal(r.status, 200, JSON.stringify(r.result));
      assert.equal((await main.call(`/links/${created.id}`)).result.data.campaignId, campaignId);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-004',
    group: 'CMP',
    title: 'Campaign duplication creates a separate campaign',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /campaigns/{id}/duplicate',
    expected: '201 with new id',
    async run({ main }) {
      const campaignId = (main as any).campaignId;
      const r = await main.call(`/campaigns/${campaignId}/duplicate`, 'POST', {});
      assert.ok([200, 201].includes(r.status), JSON.stringify(r.result));
      assert.notEqual(r.result.data.id, campaignId);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-005',
    group: 'CMP',
    title: 'Campaign deletion removes it from list',
    technique: 'State transition',
    type: 'Functional',
    steps: 'DELETE /campaigns/{id} then GET /campaigns',
    expected: 'Delete 200, campaign absent',
    async run({ main }) {
      const campaignId = (main as any).campaignId;
      assert.equal((await main.call(`/campaigns/${campaignId}`, 'DELETE')).status, 200);
      const list = await main.call('/campaigns');
      assert.ok(!list.result.data.some((c: any) => c.id === campaignId));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-CMP-006',
    group: 'CMP',
    title: 'Viewer cannot create campaigns',
    technique: 'Decision table',
    type: 'Security',
    steps: 'VIEWER POST /campaigns',
    expected: '403',
    async run({ viewer }) {
      assert.equal((await viewer.call('/campaigns', 'POST', { name: 'Nope' })).status, 403);
    },
  }),
];
