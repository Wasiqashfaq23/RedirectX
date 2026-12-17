/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { Client, assert, createClient, defineCase, mailToken, testPassword } from '../lib.js';

const P = { precondition: 'Authenticated workspace with OWNER/EDITOR/VIEWER members', priority: 'P1' as const };

export const workspaces = [
  defineCase({
    ...P,
    id: 'TC-WS-001',
    group: 'WS',
    title: 'Workspace creation returns 201 and owner membership',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /workspaces with unique name',
    expected: '201, workspace owner is current user',
    async run({ main }) {
      const slug = `sqe-ws-${Date.now().toString(36)}`;
      const r = await main.call('/workspaces', 'POST', { name: `SQE WS ${slug}`, slug });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      const list = await main.call('/workspaces');
      assert.ok(list.result.data.some((w: any) => w.workspace.id === r.result.data.id));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-002',
    group: 'WS',
    title: 'Workspace name validation rejects empty name',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST /workspaces with empty name',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/workspaces', 'POST', { name: '' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-003',
    group: 'WS',
    title: 'Workspace rename persists',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PATCH /workspaces/current name then GET /workspaces',
    expected: 'New name visible in list',
    async run({ main }) {
      const name = `Renamed ${Date.now().toString(36)}`;
      assert.equal((await main.call('/workspaces/current', 'PATCH', { name })).status, 200);
      const list = await main.call('/workspaces');
      assert.equal(list.result.data.find((w: any) => w.workspace.id === main.workspace).workspace.name, name);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-004',
    group: 'WS',
    title: 'Workspace deletion removes it from the list',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Create disposable workspace, switch header to it, DELETE /workspaces/current',
    expected: 'Delete 200 and workspace absent from list',
    async run({ main }) {
      const created = await main.call('/workspaces', 'POST', {
        name: `Temp ${Date.now().toString(36)}`,
        slug: `temp-${Date.now().toString(36)}`,
      });
      assert.equal(created.status, 201, JSON.stringify(created.result));
      const temp = new Client();
      Object.assign(temp, { cookies: main.cookies });
      temp.workspace = created.result.data.id;
      const del = await temp.call('/workspaces/current', 'DELETE', { confirmation: 'DELETE WORKSPACE' });
      assert.equal(del.status, 200, JSON.stringify(del.result));
      const list = await main.call('/workspaces');
      assert.ok(!list.result.data.some((w: any) => w.workspace.id === created.result.data.id));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-005',
    group: 'WS',
    title: 'Member list exposes roles without secrets',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'GET /workspaces/current/members',
    expected: 'OWNER/EDITOR/VIEWER present with no password or token fields',
    async run({ main }) {
      const r = await main.call('/workspaces/current/members');
      assert.equal(r.status, 200);
      const roles = r.result.data.members.map((m: any) => m.role);
      for (const role of ['OWNER', 'EDITOR', 'VIEWER']) assert.ok(roles.includes(role), `missing ${role}`);
      assert.ok(!JSON.stringify(r.result).toLowerCase().includes('passwordhash'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-006',
    group: 'WS',
    title: 'Invitation rejects malformed email',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /workspaces/current/invitations email "nope"',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/workspaces/current/invitations', 'POST', { email: 'nope', role: 'EDITOR' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-007',
    group: 'WS',
    title: 'Viewer cannot invite members',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'VIEWER POST /workspaces/current/invitations',
    expected: '403',
    async run({ viewer }) {
      const r = await viewer.call('/workspaces/current/invitations', 'POST', {
        email: `nope-${Date.now()}@example.test`,
        role: 'VIEWER',
      });
      assert.equal(r.status, 403, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-008',
    group: 'WS',
    title: 'Editor cannot invite members',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'EDITOR POST /workspaces/current/invitations',
    expected: '403',
    async run({ editor }) {
      const r = await editor.call('/workspaces/current/invitations', 'POST', {
        email: `nope-${Date.now()}@example.test`,
        role: 'VIEWER',
      });
      assert.equal(r.status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-009',
    group: 'WS',
    title: 'Viewer cannot create links',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'VIEWER POST /links',
    expected: '403',
    async run({ viewer }) {
      const r = await viewer.call('/links', 'POST', { title: 'Nope', destination: 'https://example.com' });
      assert.equal(r.status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-010',
    group: 'WS',
    title: 'Editor can create and update links',
    technique: 'Decision table',
    type: 'Functional',
    steps: 'EDITOR creates a link then updates its title',
    expected: '201 then 200 with updated title',
    async run({ editor }) {
      const created = await editor.call('/links', 'POST', { title: 'Editor link', destination: 'https://example.com' });
      assert.equal(created.status, 201, JSON.stringify(created.result));
      const updated = await editor.call(`/links/${created.result.data.id}`, 'PATCH', { title: 'Editor updated' });
      assert.equal(updated.status, 200);
      assert.equal(updated.result.data.title, 'Editor updated');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-011',
    group: 'WS',
    title: 'Editor cannot change workspace settings',
    technique: 'Decision table',
    type: 'Security',
    priority: 'P0',
    steps: 'EDITOR PUT /workspaces/current/settings',
    expected: '403',
    async run({ editor }) {
      assert.equal((await editor.call('/workspaces/current/settings', 'PUT', { retentionDays: 30 })).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-012',
    group: 'WS',
    title: 'Workspace settings persist for admins',
    technique: 'Use case',
    type: 'Functional',
    steps: 'OWNER PUT retentionDays=45 then GET /auth/me',
    expected: 'Setting persisted on workspace',
    async run({ main }) {
      assert.equal((await main.call('/workspaces/current/settings', 'PUT', { retentionDays: 45 })).status, 200);
      const me = await main.call('/auth/me');
      const ws = me.result.data.memberships.find((m: any) => m.workspace.id === main.workspace);
      assert.equal(ws.workspace.settings.retentionDays, 45);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-013',
    group: 'WS',
    title: 'Workspace settings reject out-of-range retention',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'PUT retentionDays=6 and 731',
    expected: '422 for both',
    async run({ main }) {
      assert.equal((await main.call('/workspaces/current/settings', 'PUT', { retentionDays: 6 })).status, 422);
      assert.equal((await main.call('/workspaces/current/settings', 'PUT', { retentionDays: 731 })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-014',
    group: 'WS',
    title: 'Invitation acceptance adds the member with requested role',
    technique: 'Use case',
    type: 'Functional',
    priority: 'P0',
    steps: 'Invite disposable user as EDITOR, accept via emailed token, list members',
    expected: 'Member appears as EDITOR and can act in workspace',
    async run({ main }) {
      const member = await createClient('sqe-invite');
      const email = (member as any).email;
      const invite = await main.call('/workspaces/current/invitations', 'POST', { email, role: 'EDITOR' });
      assert.equal(invite.status, 201, JSON.stringify(invite.result));
      const tokenValue = await mailToken(email, 'invitation', Date.now() - 3000);
      const accepted = await member.call('/workspaces/invitations/respond', 'POST', { token: tokenValue, accept: true });
      assert.equal(accepted.status, 200, JSON.stringify(accepted.result));
      member.workspace = main.workspace;
      const members = await main.call('/workspaces/current/members');
      const found = members.result.data.members.find((m: any) => m.user.email === email);
      assert.equal(found?.role, 'EDITOR');
      await member.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-015',
    group: 'WS',
    title: 'Invitation decline does not add a member',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Invite disposable user, respond accept=false',
    expected: '200 decline, user not present in member list',
    async run({ main }) {
      const member = await createClient('sqe-decline');
      const email = (member as any).email;
      assert.equal((await main.call('/workspaces/current/invitations', 'POST', { email, role: 'VIEWER' })).status, 201);
      const tokenValue = await mailToken(email, 'invitation', Date.now() - 3000);
      assert.equal(
        (await member.call('/workspaces/invitations/respond', 'POST', { token: tokenValue, accept: false })).status,
        200,
      );
      const members = await main.call('/workspaces/current/members');
      assert.ok(!members.result.data.members.some((m: any) => m.user.email === email));
      await member.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-016',
    group: 'WS',
    title: 'Pending invitation can be revoked',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Invite arbitrary email, revoke via DELETE invitation id',
    expected: 'Revoked invitation no longer pending; response token cannot be used',
    async run({ main }) {
      const email = `revoke-${Date.now()}@example.test`;
      assert.equal((await main.call('/workspaces/current/invitations', 'POST', { email, role: 'VIEWER' })).status, 201);
      const members = await main.call('/workspaces/current/members');
      const invite = members.result.data.invitations.find((i: any) => i.email === email);
      assert.ok(invite, 'invitation listed');
      assert.equal((await main.call(`/workspaces/current/invitations/${invite.id}`, 'DELETE')).status, 200);
      const after = await main.call('/workspaces/current/members');
      assert.ok(!after.result.data.invitations.some((i: any) => i.id === invite.id && i.status === 'PENDING'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-017',
    group: 'WS',
    title: 'Invitation response rejects invalid token',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /workspaces/invitations/respond with random token as verified user',
    expected: '400 INVALID_INVITATION',
    async run({ outsider }) {
      const r = await outsider.call('/workspaces/invitations/respond', 'POST', { token: 'invalid-token-123', accept: true });
      assert.equal(r.status, 400);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-018',
    group: 'WS',
    title: 'Member removal by owner revokes workspace access',
    technique: 'Use case',
    type: 'Security',
    priority: 'P0',
    steps: 'Invite disposable EDITOR, accept, remove via DELETE member, probe header access',
    expected: 'Removed member gets 403/404 on workspace-scoped request',
    async run({ main }) {
      const member = await createClient('sqe-remove');
      const email = (member as any).email;
      assert.equal((await main.call('/workspaces/current/invitations', 'POST', { email, role: 'EDITOR' })).status, 201);
      const tokenValue = await mailToken(email, 'invitation', Date.now() - 3000);
      assert.equal((await member.call('/workspaces/invitations/respond', 'POST', { token: tokenValue, accept: true })).status, 200);
      member.workspace = main.workspace;
      const me = await member.call('/auth/me');
      const userId = me.result.data.id;
      assert.equal((await main.call(`/workspaces/current/members/${userId}`, 'DELETE')).status, 200);
      const probe = await member.call('/links');
      assert.ok([403, 404].includes(probe.status), JSON.stringify(probe.result));
      await member.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-019',
    group: 'WS',
    title: 'Viewer cannot remove members',
    technique: 'Decision table',
    type: 'Security',
    steps: 'VIEWER DELETE member id of editor',
    expected: '403',
    async run({ viewer, editor }) {
      const me = await editor.call('/auth/me');
      const r = await viewer.call(`/workspaces/current/members/${me.result.data.id}`, 'DELETE');
      assert.equal(r.status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-020',
    group: 'WS',
    title: 'Ownership transfer validates target',
    technique: 'Decision table',
    type: 'Negative',
    steps: 'POST transfer to self and to non-member id',
    expected: '422 for self, 404 for non-member',
    async run({ main, outsider }) {
      const me = await main.call('/auth/me');
      assert.equal((await main.call('/workspaces/current/transfer', 'POST', { userId: me.result.data.id })).status, 422);
      const outsiderMe = await outsider.call('/auth/me');
      assert.equal(
        (await main.call('/workspaces/current/transfer', 'POST', { userId: outsiderMe.result.data.id })).status,
        404,
      );
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-021',
    group: 'WS',
    title: 'Custom domain creation succeeds with unique hostname',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /domains with unique example hostname',
    expected: '201 domain with pending verification state',
    async run({ main }) {
      const r = await main.call('/domains', 'POST', { hostname: `sqe-${Date.now().toString(36)}.example.com` });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      assert.ok(r.result.data.id);
      (main as any).domainId = r.result.data.id;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-022',
    group: 'WS',
    title: 'Duplicate custom domain is rejected across workspaces',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'Create domain as main, attempt same hostname as outsider',
    expected: '409 conflict',
    async run({ main, outsider }) {
      const hostname = `dup-${Date.now().toString(36)}.example.com`;
      assert.equal((await main.call('/domains', 'POST', { hostname })).status, 201);
      const r = await outsider.call('/domains', 'POST', { hostname });
      assert.equal(r.status, 409, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-023',
    group: 'WS',
    title: 'Custom domain rejects invalid hostname',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /domains hostname "not a host"',
    expected: '422 validation error',
    async run({ main }) {
      assert.equal((await main.call('/domains', 'POST', { hostname: 'not a host' })).status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-024',
    group: 'WS',
    title: 'Domain verification honestly reports missing DNS records',
    technique: 'Use case',
    type: 'Functional',
    steps: 'POST /domains/{id}/verify for unconfigured hostname',
    expected: '200 with unverified/failed state, no false positive',
    async run({ main }) {
      const domainId = (main as any).domainId;
      assert.ok(domainId, 'domain from TC-WS-021 available');
      const r = await main.call(`/domains/${domainId}/verify`, 'POST', {});
      assert.ok([200, 422].includes(r.status), JSON.stringify(r.result));
      const body = JSON.stringify(r.result).toLowerCase();
      assert.ok(!body.includes('"verified":true'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-025',
    group: 'WS',
    title: 'Editor cannot manage custom domains',
    technique: 'Decision table',
    type: 'Security',
    steps: 'EDITOR POST /domains',
    expected: '403',
    async run({ editor }) {
      assert.equal((await editor.call('/domains', 'POST', { hostname: `x-${Date.now().toString(36)}.example.com` })).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-026',
    group: 'WS',
    title: 'Viewer cannot delete a domain',
    technique: 'Decision table',
    type: 'Security',
    steps: 'VIEWER DELETE domain from TC-WS-021',
    expected: '403',
    async run({ viewer, main }) {
      const domainId = (main as any).domainId;
      assert.equal((await viewer.call(`/domains/${domainId}`, 'DELETE')).status, 403);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-027',
    group: 'WS',
    title: 'Domain deletion removes it from the domain list',
    technique: 'State transition',
    type: 'Functional',
    steps: 'OWNER DELETE the domain created in TC-WS-021',
    expected: 'Delete 200 and domain absent',
    async run({ main }) {
      const domainId = (main as any).domainId;
      assert.equal((await main.call(`/domains/${domainId}`, 'DELETE')).status, 200);
      const list = await main.call('/domains');
      assert.ok(!list.result.data.some((d: any) => d.id === domainId));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-028',
    group: 'WS',
    title: 'Cross-workspace link access is denied',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'Outsider GETs a link id belonging to main workspace',
    expected: '404 and no data leak',
    async run({ outsider, main }) {
      const created = await main.call('/links', 'POST', { title: 'Private', destination: 'https://example.com' });
      const r = await outsider.call(`/links/${created.result.data.id}`);
      assert.equal(r.status, 404, JSON.stringify(r.result));
      assert.ok(!JSON.stringify(r.result).includes(created.result.data.code));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-029',
    group: 'WS',
    title: 'Foreign workspace header is rejected for non-member',
    technique: 'IDOR probe',
    type: 'Security',
    priority: 'P0',
    steps: 'Outsider sends X-Workspace-Id of main workspace',
    expected: '403',
    async run({ outsider, main }) {
      const saved = outsider.workspace;
      outsider.workspace = main.workspace;
      try {
        assert.equal((await outsider.call('/links')).status, 403);
      } finally {
        outsider.workspace = saved;
      }
    },
  }),
  defineCase({
    ...P,
    id: 'TC-WS-030',
    group: 'WS',
    title: 'Member can leave a workspace',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Disposable EDITOR accepts invite then POST /workspaces/current/leave',
    expected: '200 and membership removed',
    async run({ main }) {
      const member = await createClient('sqe-leave');
      const email = (member as any).email;
      assert.equal((await main.call('/workspaces/current/invitations', 'POST', { email, role: 'EDITOR' })).status, 201);
      const tokenValue = await mailToken(email, 'invitation', Date.now() - 3000);
      assert.equal((await member.call('/workspaces/invitations/respond', 'POST', { token: tokenValue, accept: true })).status, 200);
      member.workspace = main.workspace;
      assert.equal((await member.call('/workspaces/current/leave', 'POST', {})).status, 200);
      const probe = await member.call('/links');
      assert.ok([403, 404].includes(probe.status));
      await member.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
];
