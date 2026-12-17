/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { Client, assert, defineCase } from '../lib.js';

const P = { precondition: 'Owner/admin session in seeded workspace', priority: 'P1' as const };

export const webhooks = [
  defineCase({
    ...P,
    id: 'TC-WHK-001',
    group: 'WHK',
    title: 'Webhook creation returns secret once',
    technique: 'Use case',
    type: 'Functional',
    priority: 'P0',
    steps: 'POST /webhooks with example.com HTTPS URL',
    expected: '201 with id and secret',
    async run({ main }) {
      const r = await main.call('/webhooks', 'POST', {
        name: 'SQE hook',
        url: 'https://example.com/hook',
        events: ['link.expired'],
      });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.ok(r.result.data.id);
      assert.ok(typeof r.result.data.secret === 'string' && r.result.data.secret.length >= 16);
      (main as any).webhookId = r.result.data.id;
      (main as any).webhookSecret = r.result.data.secret;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-002',
    group: 'WHK',
    title: 'Webhook list does not expose secrets',
    technique: 'Checklist',
    type: 'Security',
    steps: 'GET /webhooks',
    expected: 'Created webhook listed without secret or encryptedSecret',
    async run({ main }) {
      const secret = (main as any).webhookSecret;
      const r = await main.call('/webhooks');
      assert.equal(r.status, 200);
      const body = JSON.stringify(r.result);
      assert.ok(body.includes((main as any).webhookId));
      assert.ok(!body.includes(secret));
      assert.ok(!body.toLowerCase().includes('encryptedsecret'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-003',
    group: 'WHK',
    title: 'Webhook private destination is blocked (SSRF)',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'POST /webhooks with http://127.0.0.1/hook',
    expected: '422 blocked',
    async run({ main }) {
      const r = await main.call('/webhooks', 'POST', {
        name: 'Evil',
        url: 'http://127.0.0.1/hook',
        events: ['link.expired'],
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-004',
    group: 'WHK',
    title: 'Webhook rejects unknown event name',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /webhooks with event "link.hacked"',
    expected: '422 validation error',
    async run({ main }) {
      const r = await main.call('/webhooks', 'POST', {
        name: 'Bad event',
        url: 'https://example.com/hook',
        events: ['link.hacked'],
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-005',
    group: 'WHK',
    title: 'Webhook rejects empty events array',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST /webhooks with events []',
    expected: '422 validation error',
    async run({ main }) {
      const r = await main.call('/webhooks', 'POST', {
        name: 'No events',
        url: 'https://example.com/hook',
        events: [],
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-006',
    group: 'WHK',
    title: 'Webhook secret rotation issues new secret',
    technique: 'State transition',
    type: 'Security',
    steps: 'POST /webhooks/{id}/rotate',
    expected: '200 with secret different from original',
    async run({ main }) {
      const old = (main as any).webhookSecret;
      const r = await main.call(`/webhooks/${(main as any).webhookId}/rotate`, 'POST', {});
      assert.equal(r.status, 200, JSON.stringify(r.result));
      assert.ok(r.result.data.secret && r.result.data.secret !== old);
      (main as any).webhookSecret = r.result.data.secret;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-007',
    group: 'WHK',
    title: 'Disabled webhook refuses test event',
    technique: 'Decision table',
    type: 'Negative',
    steps: 'PATCH enabled=false then POST /webhooks/{id}/test',
    expected: '409 WEBHOOK_DISABLED',
    async run({ main }) {
      const id = (main as any).webhookId;
      assert.equal((await main.call(`/webhooks/${id}`, 'PATCH', { enabled: false })).status, 200);
      const r = await main.call(`/webhooks/${id}/test`, 'POST', {});
      assert.equal(r.status, 409, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-008',
    group: 'WHK',
    title: 'Enabled webhook queues a test delivery',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PATCH enabled=true then POST /webhooks/{id}/test',
    expected: '202 queued and delivery appears in history',
    async run({ main }) {
      const id = (main as any).webhookId;
      assert.equal((await main.call(`/webhooks/${id}`, 'PATCH', { enabled: true })).status, 200);
      const r = await main.call(`/webhooks/${id}/test`, 'POST', {});
      assert.equal(r.status, 202, JSON.stringify(r.result));
      const list = await main.call('/webhooks');
      const hook = list.result.data.find((w: any) => w.id === id);
      assert.ok(hook.deliveries.length >= 1);
      assert.ok('attempts' in hook.deliveries[0] && 'status' in hook.deliveries[0]);
      (main as any).deliveryId = hook.deliveries[0].id;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-009',
    group: 'WHK',
    title: 'Manual retry of unknown delivery is rejected',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /webhook-deliveries/unknown/retry',
    expected: '409 INVALID_DELIVERY or 404',
    async run({ main }) {
      const r = await main.call('/webhook-deliveries/not-a-delivery/retry', 'POST', {});
      assert.ok([404, 409].includes(r.status), JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-010',
    group: 'WHK',
    title: 'Webhook deletion removes subscription',
    technique: 'State transition',
    type: 'Functional',
    steps: 'DELETE /webhooks/{id} then list',
    expected: '200 and webhook absent',
    async run({ main }) {
      const id = (main as any).webhookId;
      assert.equal((await main.call(`/webhooks/${id}`, 'DELETE')).status, 200);
      const list = await main.call('/webhooks');
      assert.ok(!list.result.data.some((w: any) => w.id === id));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-011',
    group: 'WHK',
    title: 'Editor cannot manage webhooks',
    technique: 'Decision table',
    type: 'Security',
    steps: 'EDITOR GET /webhooks and POST /webhooks',
    expected: '403 for both',
    async run({ editor }) {
      assert.equal((await editor.call('/webhooks')).status, 403);
      assert.equal(
        (
          await editor.call('/webhooks', 'POST', {
            name: 'Nope',
            url: 'https://example.com/hook',
            events: ['link.expired'],
          })
        ).status,
        403,
      );
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-012',
    group: 'WHK',
    title: 'Viewer cannot read webhooks',
    technique: 'Decision table',
    type: 'Security',
    steps: 'VIEWER GET /webhooks',
    expected: '403',
    async run({ viewer }) {
      assert.equal((await viewer.call('/webhooks')).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-013',
    group: 'WHK',
    title: 'Webhook update to internal URL is blocked',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'PATCH /webhooks/{id} url=http://169.254.169.254',
    expected: '422 blocked',
    async run({ main }) {
      const r = await main.call('/webhooks', 'POST', {
        name: 'Temp hook',
        url: 'https://example.com/hook2',
        events: ['link.expired'],
      });
      assert.equal(r.status, 201);
      const patch = await main.call(`/webhooks/${r.result.data.id}`, 'PATCH', {
        url: 'http://169.254.169.254/latest/meta-data',
      });
      assert.equal(patch.status, 422, JSON.stringify(patch.result));
      await main.call(`/webhooks/${r.result.data.id}`, 'DELETE');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-014',
    group: 'WHK',
    title: 'API key creation returns secret once and lists metadata only',
    technique: 'Use case',
    type: 'Security',
    priority: 'P0',
    steps: 'POST /api-keys scoped read; GET /api-keys',
    expected: '201 with sl_ secret; list has prefix/usage but not secret or hash',
    async run({ main }) {
      const r = await main.call('/api-keys', 'POST', { name: 'SQE read key', scopes: ['read'] });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.ok(String(r.result.data.secret).startsWith('sl_'));
      (main as any).readKeyId = r.result.data.id;
      (main as any).readKeySecret = r.result.data.secret;
      const list = await main.call('/api-keys');
      const body = JSON.stringify(list.result);
      assert.ok(!body.includes(r.result.data.secret));
      assert.ok(!body.toLowerCase().includes('keyhash'));
      const row = list.result.data.find((k: any) => k.id === r.result.data.id);
      assert.ok(row?.prefix && row.prefix.startsWith('sl_'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-015',
    group: 'WHK',
    title: 'API key with read scope can read links',
    technique: 'Use case',
    type: 'Security',
    steps: 'GET /links with Authorization Bearer read key',
    expected: '200 workspace links (no session cookie)',
    async run({ main }) {
      const key = new Client();
      key.bearer = (main as any).readKeySecret;
      key.workspace = main.workspace;
      const r = await key.call('/links?limit=1');
      assert.equal(r.status, 200, JSON.stringify(r.result));
      assert.ok(Array.isArray(r.result.data));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-016',
    group: 'WHK',
    title: 'API key with read scope cannot create links',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'POST /links with read-only bearer key',
    expected: '403 FORBIDDEN',
    async run({ main }) {
      const key = new Client();
      key.bearer = (main as any).readKeySecret;
      key.workspace = main.workspace;
      const r = await key.call('/links', 'POST', { title: 'Nope', destination: 'https://example.com' });
      assert.equal(r.status, 403, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-017',
    group: 'WHK',
    title: 'API key with write scope can create links in its workspace',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create write key, POST /links via bearer',
    expected: '201 created in owner workspace',
    async run({ main }) {
      const created = await main.call('/api-keys', 'POST', { name: 'SQE write key', scopes: ['write'] });
      assert.equal(created.status, 201);
      (main as any).writeKeyId = created.result.data.id;
      (main as any).writeKeySecret = created.result.data.secret;
      const key = new Client();
      key.bearer = created.result.data.secret;
      key.workspace = main.workspace;
      const r = await key.call('/links', 'POST', { title: 'Created by API key', destination: 'https://example.com' });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.ok(r.result.data.id);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-018',
    group: 'WHK',
    title: 'API key rotation invalidates the previous secret',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Rotate write key; old secret 401, new secret 200',
    expected: 'Rotation returns 200; old key secret gets 401 and new secret gets 200',
    async run({ main }) {
      const oldSecret = (main as any).writeKeySecret;
      const rotated = await main.call(`/api-keys/${(main as any).writeKeyId}/rotate`, 'POST', {});
      assert.equal(rotated.status, 200, JSON.stringify(rotated.result));
      const oldKey = new Client();
      oldKey.bearer = oldSecret;
      oldKey.workspace = main.workspace;
      assert.equal((await oldKey.call('/links?limit=1')).status, 401);
      const newKey = new Client();
      newKey.bearer = rotated.result.data.secret;
      newKey.workspace = main.workspace;
      assert.equal((await newKey.call('/links?limit=1')).status, 200);
      (main as any).writeKeySecret = rotated.result.data.secret;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-019',
    group: 'WHK',
    title: 'API key revocation blocks further use',
    technique: 'State transition',
    type: 'Security',
    steps: 'DELETE /api-keys/{id} then use bearer',
    expected: 'Delete 200 and subsequent request 401',
    async run({ main }) {
      const id = (main as any).writeKeyId;
      assert.equal((await main.call(`/api-keys/${id}`, 'DELETE')).status, 200);
      const key = new Client();
      key.bearer = (main as any).writeKeySecret;
      key.workspace = main.workspace;
      assert.equal((await key.call('/links?limit=1')).status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-020',
    group: 'WHK',
    title: 'API key daily quota is enforced',
    technique: 'Boundary value analysis',
    type: 'Security',
    steps: 'Create key with dailyQuota=1, issue two requests',
    expected: 'First 200, second 429 RATE_LIMIT',
    async run({ main }) {
      const created = await main.call('/api-keys', 'POST', {
        name: 'SQE quota key',
        scopes: ['read'],
        dailyQuota: 1,
      });
      assert.equal(created.status, 201, JSON.stringify(created.result));
      const key = new Client();
      key.bearer = created.result.data.secret;
      key.workspace = main.workspace;
      const first = await key.call('/links?limit=1');
      assert.equal(first.status, 200, JSON.stringify(first.result));
      const second = await key.call('/links?limit=1');
      assert.equal(second.status, 429, JSON.stringify(second.result));
      await main.call(`/api-keys/${created.result.data.id}`, 'DELETE');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-021',
    group: 'WHK',
    title: 'API key usage is recorded in the key list',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Use read key then GET /api-keys',
    expected: 'Usage row exists and lastUsedAt is set',
    async run({ main }) {
      const list = await main.call('/api-keys');
      const row = list.result.data.find((k: any) => k.id === (main as any).readKeyId);
      assert.ok(row, 'read key listed');
      assert.ok(row.lastUsedAt, 'lastUsedAt set');
      assert.ok(Array.isArray(row.usage) && row.usage.length >= 1);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-022',
    group: 'WHK',
    title: 'Expired API key is rejected',
    technique: 'Boundary value analysis',
    type: 'Security',
    steps: 'Create key expiring in the past, use it',
    expected: '401 INVALID_API_KEY',
    async run({ main }) {
      const created = await main.call('/api-keys', 'POST', {
        name: 'SQE expired key',
        scopes: ['read'],
        expiresAt: new Date(Date.now() - 60000).toISOString(),
      });
      assert.equal(created.status, 201, JSON.stringify(created.result));
      const key = new Client();
      key.bearer = created.result.data.secret;
      key.workspace = main.workspace;
      assert.equal((await key.call('/links?limit=1')).status, 401);
      await main.call(`/api-keys/${created.result.data.id}`, 'DELETE');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-023',
    group: 'WHK',
    title: 'Editor cannot manage API keys',
    technique: 'Decision table',
    type: 'Security',
    steps: 'EDITOR GET and POST /api-keys',
    expected: '403 for both',
    async run({ editor }) {
      assert.equal((await editor.call('/api-keys')).status, 403);
      assert.equal((await editor.call('/api-keys', 'POST', { name: 'Nope', scopes: ['read'] })).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-024',
    group: 'WHK',
    title: 'Invalid bearer token is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'GET /links with Authorization Bearer bogus',
    expected: '401 INVALID_API_KEY',
    async run() {
      const key = new Client();
      key.bearer = 'sl_bogus_token_value';
      key.workspace = 'any';
      const r = await key.call('/links?limit=1');
      assert.equal(r.status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WHK-025',
    group: 'WHK',
    title: 'API key cannot read another workspace via header',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'Read key sends X-Workspace-Id of foreign workspace',
    expected: '403 FORBIDDEN',
    async run({ main, outsider }) {
      const key = new Client();
      key.bearer = (main as any).readKeySecret;
      key.workspace = outsider.workspace;
      const r = await key.call('/links?limit=1');
      assert.equal(r.status, 403, JSON.stringify(r.result));
      await main.call(`/api-keys/${(main as any).readKeyId}`, 'DELETE');
    },
  }),
];
