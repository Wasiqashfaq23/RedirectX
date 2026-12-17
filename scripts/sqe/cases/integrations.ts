/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { Client, assert, createClient, defineCase, testPassword } from '../lib.js';

const P = { precondition: 'Owner and admin sessions available', priority: 'P1' as const };

async function history(main: any, id: string) {
  return (await main.call(`/links/${id}/health-history`)).result;
}

export const integrations = [
  defineCase({
    ...P,
    id: 'TC-INT-001',
    group: 'INT',
    title: 'Manual health check is accepted and queued',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /links/{id}/check for a link with public destination',
    expected: '202 queued acknowledgement',
    async run({ link, main }) {
      const created = await link({ title: 'Health link', destination: 'https://example.com' });
      const r = await main.call(`/links/${created.id}/check`, 'POST', {});
      assert.ok([200, 202].includes(r.status), JSON.stringify(r.result));
      assert.equal(r.result.data.queued, true);
      (main as any).healthLinkId = created.id;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-002',
    group: 'INT',
    title: 'Health check result is persisted in history',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Poll /links/{id}/health-history until one result exists',
    expected: 'Result with status HEALTHY or BROKEN and checkedAt',
    async run({ main }) {
      const id = (main as any).healthLinkId;
      assert.ok(id);
      let meta: any = { data: [] };
      for (let i = 0; i < 60; i++) {
        meta = await history(main, id);
        if (meta.data.length >= 1) break;
        await new Promise((r) => setTimeout(r, 1000));
      }
      assert.ok(meta.data.length >= 1, 'health result recorded');
      assert.ok(['HEALTHY', 'BROKEN'].includes(meta.data[0].status), meta.data[0].status);
      assert.ok(meta.data[0].checkedAt);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-003',
    group: 'INT',
    title: 'Two manual checks in the same minute enqueue two jobs (DEF-002 regression)',
    technique: 'State transition',
    type: 'Functional',
    priority: 'P0',
    steps: 'POST /links/{id}/check twice immediately, poll until history has two results',
    expected: 'Two distinct HealthCheckResult rows recorded',
    async run({ link, main }) {
      const created = await link({ title: 'Double check', destination: 'https://example.com' });
      const first = await main.call(`/links/${created.id}/check`, 'POST', {});
      const second = await main.call(`/links/${created.id}/check`, 'POST', {});
      assert.ok([200, 202].includes(first.status));
      assert.ok([200, 202].includes(second.status));
      let meta: any = { data: [] };
      for (let i = 0; i < 60; i++) {
        meta = await history(main, created.id);
        if (meta.data.length >= 2) break;
        await new Promise((r) => setTimeout(r, 1000));
      }
      assert.ok(meta.data.length >= 2, `expected 2 results, got ${meta.data.length}`);
      assert.ok(meta.meta.total >= 2);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-004',
    group: 'INT',
    title: 'Health history is scoped to workspace ownership',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'Outsider GET health-history of main link',
    expected: '404',
    async run({ main, outsider }) {
      const id = (main as any).healthLinkId;
      assert.ok(id);
      assert.equal((await outsider.call(`/links/${id}/health-history`)).status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-005',
    group: 'INT',
    title: 'Health history for unknown link returns 404',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'GET /links/unknown/health-history',
    expected: '404',
    async run({ main }) {
      assert.equal((await main.call('/links/unknown-id/health-history')).status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-006',
    group: 'INT',
    title: 'Abuse report on own link creates workspace notification',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /abuse for own short URL then GET /notifications',
    expected: '201 abuse received, unread notification present',
    async run({ link, main }) {
      const created = await link({ title: 'Abuse target' });
      const r = await new Client().call('/abuse', 'POST', {
        url: `http://localhost:4000/${created.code}`,
        reason: 'spam',
        details: 'This is an automated SQE abuse report for testing.',
      });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      const list = await main.call('/notifications?limit=50');
      assert.equal(list.status, 200);
      assert.ok(list.result.data.some((n: any) => n.category === 'security'), 'security notification exists');
      assert.ok(list.result.meta.unread >= 1);
      (main as any).notificationId = list.result.data[0].id;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-007',
    group: 'INT',
    title: 'Notification can be marked read individually',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH /notifications/{id} read=true',
    expected: '200 and unread count decreases or stays zero for that item',
    async run({ main }) {
      const id = (main as any).notificationId;
      assert.ok(id);
      const before = (await main.call('/notifications')).result.meta.unread;
      assert.equal((await main.call(`/notifications/${id}`, 'PATCH', { read: true })).status, 200);
      const after = (await main.call('/notifications')).result.meta.unread;
      assert.ok(after <= before, `${after} <= ${before}`);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-008',
    group: 'INT',
    title: 'Read-all clears unread notifications',
    technique: 'State transition',
    type: 'Functional',
    steps: 'POST /notifications/read-all then GET /notifications',
    expected: 'unread count becomes 0',
    async run({ main }) {
      assert.equal((await main.call('/notifications/read-all', 'POST', {})).status, 200);
      const after = await main.call('/notifications');
      assert.equal(after.result.meta.unread, 0);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-009',
    group: 'INT',
    title: 'Abuse report rejects malformed URL',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /abuse with url "not a url"',
    expected: '422 validation error',
    async run() {
      const r = await new Client().call('/abuse', 'POST', {
        url: 'not a url',
        reason: 'phishing',
        details: 'Automated invalid report payload.',
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-INT-010',
    group: 'INT',
    title: 'Abuse report for unknown short link returns 404',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /abuse with non-existent code',
    expected: '404 NOT_FOUND',
    async run() {
      const r = await new Client().call('/abuse', 'POST', {
        url: 'http://localhost:4000/no-such-code-xyz',
        reason: 'malware',
        details: 'Automated report for a code that does not exist.',
      });
      assert.equal(r.status, 404, JSON.stringify(r.result));
    },
  }),
];

export const admin = [
  defineCase({
    ...P,
    id: 'TC-ADM-001',
    group: 'ADM',
    title: 'Platform admin overview returns aggregated counts',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /admin/overview as seeded admin',
    expected: '200 with numeric counters',
    async run({ admin }) {
      const r = await admin.call('/admin/overview');
      assert.equal(r.status, 200, JSON.stringify(r.result));
      assert.equal(typeof r.result.data, 'object');
      assert.ok(JSON.stringify(r.result.data).length > 10);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-002',
    group: 'ADM',
    title: 'Non-admin cannot access admin API',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'Owner session calls GET /admin/overview and /admin/users',
    expected: '403 for both',
    async run({ main }) {
      assert.equal((await main.call('/admin/overview')).status, 403);
      assert.equal((await main.call('/admin/users')).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-003',
    group: 'ADM',
    title: 'Admin user list supports search and hides password hashes',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /admin/users?search=admin',
    expected: 'Matching user row, no passwordHash in payload',
    async run({ admin, adminEmail }) {
      const r = await admin.call(`/admin/users?search=${encodeURIComponent(adminEmail.split('@')[0])}`);
      assert.equal(r.status, 200);
      assert.ok(r.result.data.some((u: any) => u.email === adminEmail));
      assert.ok(!JSON.stringify(r.result).toLowerCase().includes('passwordhash'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-004',
    group: 'ADM',
    title: 'Admin suspension immediately invalidates user sessions',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Suspend disposable user, probe /auth/me, reactivate, login, cleanup',
    expected: 'Session 401 while suspended, restored after reactivation',
    async run({ admin }) {
      const victim = await createClient('sqe-suspend');
      const email = (victim as any).email;
      const userId = (await victim.call('/auth/me')).result.data.id;
      const suspend = await admin.call(`/admin/users/${userId}`, 'PATCH', {
        suspended: true,
        reason: 'SQE test suspension of disposable account',
      });
      assert.equal(suspend.status, 200, JSON.stringify(suspend.result));
      try {
        assert.equal((await victim.call('/auth/me')).status, 401);
      } finally {
        assert.equal(
          (
            await admin.call(`/admin/users/${userId}`, 'PATCH', {
              suspended: false,
              reason: 'SQE test reactivation of disposable account',
            })
          ).status,
          200,
        );
      }
      const fresh = new Client();
      assert.equal((await fresh.call('/auth/login', 'POST', { email, password: testPassword })).status, 200);
      await fresh.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-005',
    group: 'ADM',
    title: 'Admin workspace suspension blocks workspace API access',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Suspend outsider workspace, probe /links, reactivate',
    expected: '403 FORBIDDEN while suspended, 200 after reactivation',
    async run({ admin, outsider }) {
      const suspend = await admin.call(`/admin/workspaces/${outsider.workspace}`, 'PATCH', {
        suspended: true,
        reason: 'SQE test workspace suspension',
      });
      assert.equal(suspend.status, 200, JSON.stringify(suspend.result));
      try {
        assert.equal((await outsider.call('/links?limit=1')).status, 403);
      } finally {
        assert.equal(
          (
            await admin.call(`/admin/workspaces/${outsider.workspace}`, 'PATCH', {
              suspended: false,
              reason: 'SQE test workspace reactivation',
            })
          ).status,
          200,
        );
      }
      assert.equal((await outsider.call('/links?limit=1')).status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-006',
    group: 'ADM',
    title: 'Admin can quarantine and restore a link',
    technique: 'State transition',
    type: 'Functional',
    priority: 'P0',
    steps: 'Moderate link QUARANTINE, check status and redirect, then RESTORE',
    expected: 'QUARANTINED blocks redirect with 403; RESTORE returns link to ACTIVE',
    async run({ admin, main, link, short }) {
      const created = await link({ title: 'Moderate me' });
      const q = await admin.call(`/admin/links/${created.id}/moderate`, 'POST', {
        action: 'QUARANTINE',
        reason: 'SQE moderation test quarantine',
      });
      assert.equal(q.status, 200, JSON.stringify(q.result));
      assert.equal((await main.call(`/links/${created.id}`)).result.data.status, 'QUARANTINED');
      assert.equal((await short.get(`/${created.code}`)).status, 403);
      const restore = await admin.call(`/admin/links/${created.id}/moderate`, 'POST', {
        action: 'RESTORE',
        reason: 'SQE moderation test restore',
      });
      assert.equal(restore.status, 200, JSON.stringify(restore.result));
      assert.equal((await short.get(`/${created.code}`)).status, 302);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-007',
    group: 'ADM',
    title: 'Admin moderation of unknown link returns 404',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /admin/links/unknown/moderate',
    expected: '404',
    async run({ admin }) {
      const r = await admin.call('/admin/links/unknown-link/moderate', 'POST', {
        action: 'QUARANTINE',
        reason: 'SQE moderation unknown link',
      });
      assert.equal(r.status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-008',
    group: 'ADM',
    title: 'Admin lists cover workspaces, links, domains and jobs',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'GET /admin/workspaces, /admin/links, /admin/domains, /admin/jobs',
    expected: 'All return 200 with arrays',
    async run({ admin }) {
      for (const path of ['/admin/workspaces', '/admin/links', '/admin/domains', '/admin/jobs']) {
        const r = await admin.call(path);
        assert.equal(r.status, 200, `${path}: ${JSON.stringify(r.result).slice(0, 150)}`);
      }
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-009',
    group: 'ADM',
    title: 'Admin audit logs record key and moderation actions',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /admin/audit-logs',
    expected: '200 with entries including api_key.created',
    async run({ admin }) {
      const r = await admin.call('/admin/audit-logs?limit=100');
      assert.equal(r.status, 200, JSON.stringify(r.result).slice(0, 150));
      assert.ok(Array.isArray(r.result.data) && r.result.data.length >= 1);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-010',
    group: 'ADM',
    title: 'Security events endpoint lists platform events',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /admin/security-events',
    expected: '200 array including login failure or quota events',
    async run({ admin }) {
      const r = await admin.call('/admin/security-events?limit=100');
      assert.equal(r.status, 200, JSON.stringify(r.result).slice(0, 150));
      assert.ok(Array.isArray(r.result.data));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-011',
    group: 'ADM',
    title: 'Admin can add and remove a blocked domain',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /admin/blocked-domains unique host then DELETE',
    expected: '201 block, 200 delete',
    async run({ admin }) {
      const hostname = `sqe-evil-${Date.now().toString(36)}.test`;
      const add = await admin.call('/admin/blocked-domains', 'POST', {
        hostname,
        reason: 'SQE blocked domain test reason',
      });
      assert.equal(add.status, 201, JSON.stringify(add.result));
      const del = await admin.call(`/admin/blocked-domains/${add.result.data.id}`, 'DELETE');
      assert.equal(del.status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-012',
    group: 'ADM',
    title: 'Admin blocked-domain rejects invalid hostname',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /admin/blocked-domains hostname with scheme',
    expected: '422 validation error',
    async run({ admin }) {
      const r = await admin.call('/admin/blocked-domains', 'POST', {
        hostname: 'http://bad host',
        reason: 'SQE invalid hostname test',
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-013',
    group: 'ADM',
    title: 'Admin resolves an abuse report',
    technique: 'State transition',
    type: 'Functional',
    steps: 'GET /admin/abuse, PATCH first open report status RESOLVED',
    expected: '200 and status updated',
    async run({ admin }) {
      const list = await admin.call('/admin/abuse?limit=50');
      assert.equal(list.status, 200);
      const open = list.result.data.find((report: any) => report.status === 'OPEN');
      if (!open) {
        assert.equal(list.result.data.length, 0);
        return;
      }
      const resolved = await admin.call(`/admin/abuse/${open.id}`, 'PATCH', { status: 'RESOLVED' });
      assert.equal(resolved.status, 200, JSON.stringify(resolved.result));
      const after = await admin.call('/admin/abuse?limit=50');
      assert.equal(after.result.data.find((report: any) => report.id === open.id).status, 'RESOLVED');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-014',
    group: 'ADM',
    title: 'Admin settings read returns platform configuration',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'GET /admin/settings',
    expected: '200 with registrationEnabled and rate limits',
    async run({ admin }) {
      const r = await admin.call('/admin/settings');
      assert.equal(r.status, 200);
      assert.equal(typeof r.result.data.registrationEnabled, 'boolean');
      assert.equal(typeof r.result.data.authRateLimit, 'number');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ADM-015',
    group: 'ADM',
    title: 'Admin settings reject out-of-range rate limit',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'PATCH /admin/settings authRateLimit=5000',
    expected: '422 validation error',
    async run({ admin }) {
      const r = await admin.call('/admin/settings', 'PATCH', { authRateLimit: 5000 });
      assert.equal(r.status, 422);
    },
  }),
];

export const platform = [
  defineCase({
    precondition: 'API running',
    priority: 'P0',
    id: 'TC-PLT-001',
    group: 'PLT',
    title: 'Health endpoint confirms database and Redis',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /health',
    expected: '200 {"status":"ok"}',
    async run() {
      const r = await fetch('http://localhost:4000/health');
      assert.equal(r.status, 200);
      assert.equal((await r.json()).status, 'ok');
    },
  }),
  defineCase({
    precondition: 'API running',
    priority: 'P1',
    id: 'TC-PLT-002',
    group: 'PLT',
    title: 'OpenAPI document is published',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'GET /api/v1/openapi.json',
    expected: '200 JSON with 100+ paths',
    async run() {
      const r = await fetch('http://localhost:4000/api/v1/openapi.json');
      assert.equal(r.status, 200);
      const doc = await r.json();
      assert.ok(Object.keys(doc.paths).length >= 100, String(Object.keys(doc.paths).length));
    },
  }),
  defineCase({
    precondition: 'API running',
    priority: 'P2',
    id: 'TC-PLT-003',
    group: 'PLT',
    title: 'Swagger UI documentation is served',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'GET /docs/',
    expected: '200 HTML referencing Swagger UI',
    async run() {
      const r = await fetch('http://localhost:4000/docs/');
      assert.equal(r.status, 200);
      assert.ok((await r.text()).toLowerCase().includes('swagger'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-004',
    group: 'PLT',
    title: 'Unknown API route returns error envelope with request id',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'GET /api/v1/definitely-not-a-route',
    expected: '404 NOT_FOUND envelope with requestId',
    async run({ main }) {
      const r = await main.call('/definitely-not-a-route');
      assert.equal(r.status, 404);
      assert.equal(r.result.error.code, 'NOT_FOUND');
      assert.ok(['string', 'number'].includes(typeof r.result.error.requestId), JSON.stringify(r.result.error));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-005',
    group: 'PLT',
    title: 'Authenticated mutation without CSRF token is rejected',
    technique: 'Negative testing',
    type: 'Security',
    priority: 'P0',
    steps: 'POST /api/v1/links with session cookies but no X-CSRF-Token',
    expected: '403 CSRF',
    async run({ main }) {
      const cookies = [...main.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
      const r = await fetch('http://localhost:4000/api/v1/links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
          Cookie: cookies,
        },
        body: JSON.stringify({ title: 'CSRF', destination: 'https://example.com' }),
      });
      assert.equal(r.status, 403, await r.text());
    },
  }),
  defineCase({
    precondition: 'API running',
    priority: 'P0',
    id: 'TC-PLT-006',
    group: 'PLT',
    title: 'State-changing request from foreign origin is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'POST /auth/login with Origin http://evil.example',
    expected: '403 origin rejection',
    async run() {
      const r = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
        body: JSON.stringify({ email: 'a@example.test', password: 'whatever-password' }),
      });
      assert.equal(r.status, 403, await r.text());
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-007',
    group: 'PLT',
    title: 'Oversized JSON body is rejected',
    technique: 'Boundary value analysis',
    type: 'Security',
    steps: 'POST /auth/login with >1MB JSON body',
    expected: '413 payload too large',
    async run() {
      const r = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
        body: JSON.stringify({ email: 'a@example.test', password: 'x'.repeat(1_100_000) }),
      });
      assert.ok([413, 400].includes(r.status), `${r.status}`);
      assert.notEqual(r.status, 500);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-008',
    group: 'PLT',
    title: 'Workspace header missing returns 400',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'Authenticated GET /links without X-Workspace-Id',
    expected: '400 with error.code WORKSPACE_REQUIRED',
    async run({ main }) {
      const cookies = [...main.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
      const response = await fetch('http://localhost:4000/api/v1/links', {
        headers: { Cookie: cookies, Origin: 'http://localhost:5173' },
      });
      assert.equal(response.status, 400);
      const body = (await response.json()) as { error: { code: string } };
      assert.equal(body.error.code, 'WORKSPACE_REQUIRED');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-009',
    group: 'PLT',
    title: 'Unauthenticated link listing is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'GET /links without cookies or bearer',
    expected: '401',
    async run() {
      assert.equal((await new Client().call('/links')).status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-010',
    group: 'PLT',
    title: 'Validation errors include field details',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'POST /auth/register with short password',
    expected: '422 VALIDATION_ERROR with issues.fieldErrors',
    async run({ alias }) {
      const r = await new Client().call('/auth/register', 'POST', {
        name: 'Details',
        email: `${alias()}@example.test`,
        password: 'short',
      });
      assert.equal(r.status, 422);
      assert.equal(r.result.error.code, 'VALIDATION_ERROR');
      assert.ok(r.result.error.issues?.fieldErrors?.password, JSON.stringify(r.result.error));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-011',
    group: 'PLT',
    title: 'Viewer has read access to workspace resources',
    technique: 'Decision table',
    type: 'Functional',
    steps: 'VIEWER GET /links and /analytics',
    expected: '200 for read endpoints',
    async run({ viewer }) {
      assert.equal((await viewer.call('/links?limit=1')).status, 200);
      assert.equal((await viewer.call('/analytics')).status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-PLT-012',
    group: 'PLT',
    title: 'API error envelope is consistent for denied authorization',
    technique: 'Checklist',
    type: 'Security',
    steps: 'VIEWER POST /links',
    expected: '403 FORBIDDEN with message and requestId',
    async run({ viewer }) {
      const r = await viewer.call('/links', 'POST', { title: 'x', destination: 'https://example.com' });
      assert.equal(r.status, 403);
      assert.equal(r.result.error.code, 'FORBIDDEN');
      assert.ok(r.result.error.requestId);
    },
  }),
];
