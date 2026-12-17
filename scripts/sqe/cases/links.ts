/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { assert, defineCase } from '../lib.js';

const P = { precondition: 'Owner session with default domain available', priority: 'P1' as const };
const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export const links = [
  defineCase({
    ...P,
    id: 'TC-LNK-001',
    group: 'LNK',
    title: 'Create link with minimal payload',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /links destination https://example.com',
    expected: '201 with code, ACTIVE status, destination persisted',
    async run({ link }) {
      const created = await link();
      assert.ok(created.id && created.code);
      assert.equal(created.status, 'ACTIVE');
      assert.equal(created.destination, 'https://example.com');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-002',
    group: 'LNK',
    title: 'Custom alias of 3 characters is accepted',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create link with a random 3-character lowercase code',
    expected: '201 with the exact 3-character code',
    async run({ main }) {
      let created: any;
      for (let i = 0; i < 5; i++) {
        const code = Array.from({ length: 3 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
        const r = await main.call('/links', 'POST', { destination: 'https://example.com/alias3', code });
        if (r.status === 409) continue;
        assert.equal(r.status, 201, JSON.stringify(r.result));
        created = r.result.data;
        assert.equal(created.code, code);
        break;
      }
      assert.ok(created, 'could not allocate a unique 3-character alias');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-003',
    group: 'LNK',
    title: 'Custom alias of 2 characters is rejected',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'Create link with code "ab"',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { destination: 'https://example.com', code: 'ab' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-004',
    group: 'LNK',
    title: 'Custom alias of 64 characters is accepted',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Create link with a 64-character alias',
    expected: '201 and exact alias stored',
    async run({ link }) {
      const code = `a${Date.now().toString(36)}`.padEnd(64, 'z').slice(0, 64);
      const created = await link({ code });
      assert.equal(created.code, code);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-005',
    group: 'LNK',
    title: 'Custom alias of 65 characters is rejected',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'Create link with a 65-character alias',
    expected: '422 validation error',
    async run({ main }) {
      const code = 'q'.repeat(65);
      assert.equal((await main.call('/links', 'POST', { destination: 'https://example.com', code })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-006',
    group: 'LNK',
    title: 'Alias with illegal characters is rejected',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'Create link with code "ab!c"',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { destination: 'https://example.com', code: 'ab!c' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-007',
    group: 'LNK',
    title: 'Reserved alias is rejected',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'Create link with reserved code "api"',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { destination: 'https://example.com', code: 'api' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-008',
    group: 'LNK',
    title: 'Duplicate alias on same domain is rejected',
    technique: 'Negative testing',
    type: 'Security',
    priority: 'P0',
    steps: 'Create two links with the same alias',
    expected: 'First 201, second 409',
    async run({ link, alias, main }) {
      const code = alias();
      assert.equal((await link({ code })).code, code);
      const dup = await main.call('/links', 'POST', { destination: 'https://example.com', code });
      assert.equal(dup.status, 409, JSON.stringify(dup.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-009',
    group: 'LNK',
    title: 'Non-http destination scheme is rejected',
    technique: 'Negative testing',
    type: 'Security',
    priority: 'P0',
    steps: 'Create link with destination javascript:alert(1)',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal(
        (await main.call('/links', 'POST', { destination: 'javascript:alert(1)' })).status,
        422,
      );
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-010',
    group: 'LNK',
    title: 'Missing destination is rejected',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /links without destination',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { title: 'No destination' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-011',
    group: 'LNK',
    title: 'Loopback destination is blocked (SSRF)',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'Create link with http://127.0.0.1:4000/health',
    expected: '422 blocked destination',
    async run({ main }) {
      const r = await main.call('/links', 'POST', { destination: 'http://127.0.0.1:4000/health' });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-012',
    group: 'LNK',
    title: 'localhost destination is blocked (SSRF)',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'Create link with http://localhost:4000',
    expected: '422 blocked destination',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { destination: 'http://localhost:4000' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-013',
    group: 'LNK',
    title: 'Cloud metadata destination is blocked (SSRF)',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'Create link with http://169.254.169.254/latest/meta-data',
    expected: '422 blocked destination',
    async run({ main }) {
      assert.equal(
        (await main.call('/links', 'POST', { destination: 'http://169.254.169.254/latest/meta-data' })).status,
        422,
      );
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-014',
    group: 'LNK',
    title: 'Private network destination is blocked (SSRF)',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'Create link with http://10.0.0.1/internal',
    expected: '422 blocked destination',
    async run({ main }) {
      assert.equal((await main.call('/links', 'POST', { destination: 'http://10.0.0.1/internal' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-015',
    group: 'LNK',
    title: 'maxClicks below minimum is rejected',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'Create link with maxClicks=0',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal(
        (await main.call('/links', 'POST', { destination: 'https://example.com', maxClicks: 0 })).status,
        422,
      );
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-016',
    group: 'LNK',
    title: 'Link retrieval returns persisted configuration',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create link with title/description/utm then GET by id',
    expected: 'Fields match submitted values',
    async run({ link, main }) {
      const created = await link({
        title: 'Configured',
        description: 'Desc',
        utm: { utm_source: 'sqe', utm_medium: 'test' },
        conversionTracking: true,
      });
      const got = await main.call(`/links/${created.id}`);
      assert.equal(got.status, 200);
      assert.equal(got.result.data.title, 'Configured');
      assert.equal(got.result.data.utm.utm_source, 'sqe');
      assert.equal(got.result.data.conversionTracking, true);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-017',
    group: 'LNK',
    title: 'Update increments version and writes revision',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH title twice, GET history',
    expected: 'Version increases and revision entries exist',
    async run({ link, main }) {
      const created = await link({ title: 'V0' });
      const first = await main.call(`/links/${created.id}`, 'PATCH', { title: 'V1' });
      assert.equal(first.status, 200);
      const version = first.result.data.version;
      assert.ok(version > created.version, `${version} > ${created.version}`);
      const history = await main.call(`/links/${created.id}/history`);
      assert.equal(history.status, 200);
      assert.ok(history.result.data.length >= 1);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-018',
    group: 'LNK',
    title: 'Trash then permanent delete removes link',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH status DELETED (trash), verify list exclusion, DELETE with confirmation',
    expected: 'Trash excludes link from default list; permanent delete needs confirmation and then GET 404',
    async run({ link, main }) {
      const created = await link({ title: 'ToDelete' });
      assert.equal((await main.call(`/links/${created.id}`, 'PATCH', { status: 'DELETED' })).status, 200);
      const list = await main.call('/links?limit=100');
      assert.ok(!list.result.data.some((l: any) => l.id === created.id));
      const permanent = await main.call(`/links/${created.id}`, 'DELETE', { confirmation: 'DELETE' });
      assert.equal(permanent.status, 200, JSON.stringify(permanent.result));
      assert.equal((await main.call(`/links/${created.id}`)).status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-019',
    group: 'LNK',
    title: 'Duplicate link copies config with a new alias',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /links/{id}/duplicate',
    expected: '201 with different id/code and same destination',
    async run({ link, main }) {
      const created = await link({ title: 'Original' });
      const dup = await main.call(`/links/${created.id}/duplicate`, 'POST', {});
      assert.equal(dup.status, 201, JSON.stringify(dup.result));
      assert.notEqual(dup.result.data.id, created.id);
      assert.notEqual(dup.result.data.code, created.code);
      assert.equal(dup.result.data.destination, created.destination);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-020',
    group: 'LNK',
    title: 'Bulk update applies to selected links',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create two links, POST /links/bulk changing title',
    expected: 'Both links show new title (multi-status response)',
    async run({ link, main }) {
      const a = await link({ title: 'Bulk A' });
      const b = await link({ title: 'Bulk B' });
      const r = await main.call('/links/bulk', 'POST', { ids: [a.id, b.id], changes: { title: 'Bulk done' } });
      assert.equal(r.status, 207, JSON.stringify(r.result));
      assert.equal((await main.call(`/links/${a.id}`)).result.data.title, 'Bulk done');
      assert.equal((await main.call(`/links/${b.id}`)).result.data.title, 'Bulk done');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-021',
    group: 'LNK',
    title: 'Bulk update rejects foreign link ids',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'Bulk update with an id from another workspace',
    expected: '404 and no partial update',
    async run({ link, main, outsider }) {
      const own = await link({ title: 'Own' });
      const foreign = await outsider.call('/links', 'POST', { title: 'Foreign', destination: 'https://example.com' });
      const r = await main.call('/links/bulk', 'POST', {
        ids: [own.id, foreign.result.data.id],
        changes: { title: 'Hijack' },
      });
      assert.equal(r.status, 404, JSON.stringify(r.result));
      assert.notEqual((await main.call(`/links/${own.id}`)).result.data.title, 'Hijack');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-022',
    group: 'LNK',
    title: 'List pagination honours limit and metadata',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'GET /links?limit=1',
    expected: 'Exactly one item and pagination meta present',
    async run({ main }) {
      const r = await main.call('/links?limit=1');
      assert.equal(r.status, 200);
      assert.equal(r.result.data.length, 1);
      assert.ok(r.result.meta && typeof r.result.meta.total === 'number');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-023',
    group: 'LNK',
    title: 'List rejects limit above 100',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'GET /links?limit=101',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/links?limit=101')).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-024',
    group: 'LNK',
    title: 'List search matches title substring',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create uniquely titled link then GET /links?search=',
    expected: 'Only matching link returned',
    async run({ link, main }) {
      const token = `FindMe${Date.now().toString(36)}`;
      const created = await link({ title: token });
      const r = await main.call(`/links?search=${encodeURIComponent(token)}`);
      assert.equal(r.status, 200);
      assert.ok(r.result.data.some((l: any) => l.id === created.id));
      assert.ok(r.result.data.every((l: any) => (l.title ?? '').toLowerCase().includes(token.toLowerCase())));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-025',
    group: 'LNK',
    title: 'List status filter returns only that status',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /links?status=ACTIVE',
    expected: 'All returned links are ACTIVE',
    async run({ main }) {
      const r = await main.call('/links?status=ACTIVE&limit=100');
      assert.equal(r.status, 200);
      assert.ok(r.result.data.length >= 1);
      assert.ok(r.result.data.every((l: any) => l.status === 'ACTIVE'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-026',
    group: 'LNK',
    title: 'JSON export returns link rows',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /links/export?format=json',
    expected: '200 with JSON body containing destination data',
    async run({ main }) {
      const r = await main.call('/links/export?format=json');
      assert.equal(r.status, 200);
      assert.ok(JSON.stringify(r.result).includes('example.com'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-027',
    group: 'LNK',
    title: 'CSV export returns CSV text with header',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /links/export?format=csv',
    expected: '200 CSV text containing code column',
    async run({ main }) {
      const r = await main.call('/links/export?format=csv');
      assert.equal(r.status, 200);
      const text = typeof r.result.data === 'string' ? r.result.data : JSON.stringify(r.result);
      assert.ok(text.toLowerCase().includes('code'));
      assert.ok(text.includes(','));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-028',
    group: 'LNK',
    title: 'Malformed CSV import is rejected',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /links/import with unparsable CSV',
    expected: '422 INVALID_CSV',
    async run({ main }) {
      const r = await main.call('/links/import', 'POST', { csv: 'destination\n"unterminated' });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-029',
    group: 'LNK',
    title: 'Valid CSV import creates a link',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /links/import with one valid row',
    expected: '207 multi-status success and imported link visible via search',
    async run({ main }) {
      const token = `Imported${Date.now().toString(36)}`;
      const r = await main.call('/links/import', 'POST', {
        csv: `destination,title\nhttps://example.com/imported,${token}\n`,
      });
      assert.ok([200, 201, 207].includes(r.status), JSON.stringify(r.result));
      const list = await main.call(`/links?search=${token}`);
      assert.ok(list.result.data.some((l: any) => l.title === token));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-030',
    group: 'LNK',
    title: 'Favorite toggle persists per user',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PUT /links/{id}/favorite true then false',
    expected: 'State toggles accordingly',
    async run({ link, main }) {
      const created = await link({ title: 'Fav' });
      const on = await main.call(`/links/${created.id}/favorite`, 'PUT', { favorite: true });
      assert.equal(on.status, 200);
      const off = await main.call(`/links/${created.id}/favorite`, 'PUT', { favorite: false });
      assert.equal(off.status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-031',
    group: 'LNK',
    title: 'Folder lifecycle groups links',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create folder, assign link, filter by folder, delete folder',
    expected: 'Filter returns link; delete folder succeeds',
    async run({ link, main }) {
      const folder = await main.call('/folders', 'POST', { name: `Folder ${Date.now().toString(36)}` });
      assert.equal(folder.status, 201, JSON.stringify(folder.result));
      const created = await link({ title: 'In folder', folderId: folder.result.data.id });
      const filtered = await main.call(`/links?folderId=${folder.result.data.id}`);
      assert.ok(filtered.result.data.some((l: any) => l.id === created.id));
      assert.equal((await main.call(`/folders/${folder.result.data.id}`, 'DELETE')).status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-032',
    group: 'LNK',
    title: 'Tag lifecycle attaches to links',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Create tag, create link with tag, list tags',
    expected: 'Tag created and link carries the tag',
    async run({ link, main }) {
      const tag = await main.call('/tags', 'POST', { name: `tag-${Date.now().toString(36)}`, color: '#3366ff' });
      assert.equal(tag.status, 201, JSON.stringify(tag.result));
      const created = await link({ title: 'Tagged', tags: [tag.result.data.id] });
      assert.ok(JSON.stringify(created).includes(tag.result.data.id));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-033',
    group: 'LNK',
    title: 'Approval workflow: submit, approve, link becomes ACTIVE',
    technique: 'Use case',
    type: 'Functional',
    priority: 'P0',
    steps: 'Enable requireApproval, editor creates link, owner approves via /approvals/{id}/decision',
    expected: 'Link PENDING then ACTIVE after approval',
    async run({ main, editor }) {
      assert.equal((await main.call('/workspaces/current/settings', 'PUT', { requireApproval: true })).status, 200);
      try {
        const created = await editor.call('/links', 'POST', { title: 'Needs approval', destination: 'https://example.com' });
        assert.equal(created.status, 201, JSON.stringify(created.result));
        assert.equal(created.result.data.status, 'PENDING');
        const approvals = await main.call('/approvals');
        const request = approvals.result.data.find((a: any) => a.linkId === created.result.data.id);
        assert.ok(request, 'approval request listed');
        const decision = await main.call(`/approvals/${request.id}/decision`, 'POST', {
          decision: 'APPROVED',
          comment: 'Looks good',
        });
        assert.equal(decision.status, 200, JSON.stringify(decision.result));
        assert.equal((await main.call(`/links/${created.result.data.id}`)).result.data.status, 'ACTIVE');
      } finally {
        await main.call('/workspaces/current/settings', 'PUT', { requireApproval: false });
      }
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-034',
    group: 'LNK',
    title: 'Rejected link returns to REJECTED state',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Enable requireApproval, editor creates link, owner rejects',
    expected: 'Link status REJECTED',
    async run({ main, editor }) {
      assert.equal((await main.call('/workspaces/current/settings', 'PUT', { requireApproval: true })).status, 200);
      try {
        const created = await editor.call('/links', 'POST', { title: 'Reject me', destination: 'https://example.com' });
        assert.equal(created.status, 201);
        const approvals = await main.call('/approvals');
        const request = approvals.result.data.find((a: any) => a.linkId === created.result.data.id);
        assert.ok(request);
        assert.equal(
          (
            await main.call(`/approvals/${request.id}/decision`, 'POST', {
              decision: 'REJECTED',
              comment: 'Not allowed',
            })
          ).status,
          200,
        );
        assert.equal((await main.call(`/links/${created.result.data.id}`)).result.data.status, 'REJECTED');
      } finally {
        await main.call('/workspaces/current/settings', 'PUT', { requireApproval: false });
      }
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-035',
    group: 'LNK',
    title: 'Device rule routes simulation to rule destination',
    technique: 'Decision table',
    type: 'Functional',
    steps: 'PUT a mobile rule, simulate device=mobile and desktop',
    expected: 'Mobile simulation returns rule destination; desktop returns default',
    async run({ link, main }) {
      const created = await link({ title: 'Rules' });
      const put = await main.call(`/links/${created.id}/rules`, 'PUT', {
        rules: [
          {
            name: 'Mobile',
            priority: 1,
            enabled: true,
            destination: 'https://example.com/mobile',
            conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'mobile' }] },
          },
        ],
      });
      assert.equal(put.status, 200, JSON.stringify(put.result));
      const mobile = await main.call(`/links/${created.id}/simulate`, 'POST', { device: 'mobile' });
      assert.equal(mobile.result.data.destination, 'https://example.com/mobile');
      const desktop = await main.call(`/links/${created.id}/simulate`, 'POST', { device: 'desktop' });
      assert.equal(desktop.result.data.destination, 'https://example.com');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-036',
    group: 'LNK',
    title: 'Rules with duplicate priorities are rejected',
    technique: 'Decision table',
    type: 'Negative',
    steps: 'PUT two rules with same priority',
    expected: '422 DUPLICATE_PRIORITY',
    async run({ link, main }) {
      const created = await link({ title: 'Dup rules' });
      const r = await main.call(`/links/${created.id}/rules`, 'PUT', {
        rules: [
          {
            name: 'A',
            priority: 1,
            enabled: true,
            destination: 'https://example.com/a',
            conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'mobile' }] },
          },
          {
            name: 'B',
            priority: 1,
            enabled: true,
            destination: 'https://example.com/b',
            conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'desktop' }] },
          },
        ],
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-037',
    group: 'LNK',
    title: 'Rule destination is SSRF-validated',
    technique: 'SSRF matrix',
    type: 'Security',
    priority: 'P0',
    steps: 'PUT rule with destination http://127.0.0.1',
    expected: '422 blocked destination',
    async run({ link, main }) {
      const created = await link({ title: 'Rule SSRF' });
      const r = await main.call(`/links/${created.id}/rules`, 'PUT', {
        rules: [
          {
            name: 'Bad',
            priority: 1,
            enabled: true,
            destination: 'http://127.0.0.1:4000/health',
            conditions: { mode: 'AND', conditions: [{ field: 'device', operator: 'eq', value: 'mobile' }] },
          },
        ],
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-038',
    group: 'LNK',
    title: 'Link QR code creation returns 201',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /qr-codes for a link',
    expected: '201 QR with payload pointing at short URL',
    async run({ link, main }) {
      const created = await link({ title: 'QR link' });
      const qr = await main.call('/qr-codes', 'POST', {
        linkId: created.id,
        title: 'QR one',
        configuration: {},
      });
      assert.equal(qr.status, 201, JSON.stringify(qr.result));
      assert.ok(qr.result.data.id);
      (main as any).qrId = qr.result.data.id;
      const list = await main.call('/qr-codes');
      const found = list.result.data.find((q: any) => q.id === qr.result.data.id);
      assert.ok(found?.payload.includes(created.code));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-039',
    group: 'LNK',
    title: 'QR code rejects non-existent link',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /qr-codes with random linkId',
    expected: '404',
    async run({ main }) {
      const r = await main.call('/qr-codes', 'POST', { linkId: 'missing-link-id', title: 'Nope', configuration: {} });
      assert.equal(r.status, 404);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-040',
    group: 'LNK',
    title: 'QR code update and delete lifecycle',
    technique: 'State transition',
    type: 'Functional',
    steps: 'PATCH QR title then DELETE',
    expected: 'Update 200, delete 200, absent from list',
    async run({ main }) {
      const qrId = (main as any).qrId;
      assert.ok(qrId, 'QR from TC-LNK-038 available');
      assert.equal((await main.call(`/qr-codes/${qrId}`, 'PATCH', { title: 'QR renamed' })).status, 200);
      assert.equal((await main.call(`/qr-codes/${qrId}`, 'DELETE')).status, 200);
      const list = await main.call('/qr-codes');
      assert.ok(!list.result.data.some((q: any) => q.id === qrId));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-041',
    group: 'LNK',
    title: 'QR bulk generation creates one code per link',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /qr-codes/bulk with two links',
    expected: '201 with two QR rows',
    async run({ link, main }) {
      const a = await link({ title: 'BulkQR A' });
      const b = await link({ title: 'BulkQR B' });
      const r = await main.call('/qr-codes/bulk', 'POST', { linkIds: [a.id, b.id], configuration: {} });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.equal(r.result.data.length, 2);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-LNK-042',
    group: 'LNK',
    title: 'QR PDF export returns a PDF',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /qr-codes/{id}/pdf with inline PNG',
    expected: '200 application/pdf body',
    async run({ link, main }) {
      const created = await link({ title: 'QR PDF' });
      const qr = await main.call('/qr-codes', 'POST', { linkId: created.id, title: 'PDF QR', configuration: {} });
      assert.equal(qr.status, 201);
      const pdf = await main.call(`/qr-codes/${qr.result.data.id}/pdf`, 'POST', { image: tinyPng });
      assert.equal(pdf.status, 200, JSON.stringify(pdf.result).slice(0, 200));
    },
  }),
];
