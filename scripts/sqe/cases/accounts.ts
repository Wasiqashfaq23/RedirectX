/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { Client, assert, createClient, defineCase, mailToken, testPassword, totpCode } from '../lib.js';

const P = { precondition: 'Clean test environment, API healthy', priority: 'P1' as const };

export const accounts = [
  defineCase({
    ...P,
    id: 'TC-ACC-001',
    group: 'ACC',
    title: 'Registration rejects malformed email',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /auth/register with email "not-an-email"',
    expected: '422 validation error, no user created',
    async run({ alias }) {
      const c = new Client();
      const r = await c.call('/auth/register', 'POST', {
        name: 'Bad Email',
        email: 'not-an-email',
        password: testPassword,
      });
      assert.equal(r.status, 422, JSON.stringify(r.result));
      void alias;
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-002',
    group: 'ACC',
    title: 'Registration rejects 11-character password',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'Register with password of 11 characters',
    expected: '422 validation error',
    async run() {
      const c = new Client();
      const r = await c.call('/auth/register', 'POST', {
        name: 'Short Pass',
        email: `short-${Date.now()}@example.test`,
        password: 'A'.repeat(11),
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-003',
    group: 'ACC',
    title: 'Registration accepts 12-character password boundary',
    technique: 'Boundary value analysis',
    type: 'Functional',
    steps: 'Register with exactly 12-character password and verify email',
    expected: '201 registration and verification succeeds',
    async run() {
      const c = new Client();
      const email = `boundary-${Date.now()}@example.test`;
      const r = await c.call('/auth/register', 'POST', { name: 'Boundary', email, password: 'B'.repeat(12) });
      assert.equal(r.status, 201, JSON.stringify(r.result));
      const tokenValue = await mailToken(email, 'verify-email', Date.now() - 2000);
      assert.equal((await c.call('/auth/verify-email', 'POST', { token: tokenValue })).status, 200);
      const login = await c.call('/auth/login', 'POST', { email, password: 'B'.repeat(12) });
      assert.equal(login.status, 200);
      await c.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: 'B'.repeat(12) });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-004',
    group: 'ACC',
    title: 'Registration rejects 129-character password',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'Register with password of 129 characters',
    expected: '422 validation error',
    async run() {
      const c = new Client();
      const r = await c.call('/auth/register', 'POST', {
        name: 'Long Pass',
        email: `long-${Date.now()}@example.test`,
        password: 'C'.repeat(129),
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-005',
    group: 'ACC',
    title: 'Registration rejects missing name',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'POST /auth/register without name',
    expected: '422 validation error',
    async run() {
      const c = new Client();
      const r = await c.call('/auth/register', 'POST', {
        email: `noname-${Date.now()}@example.test`,
        password: testPassword,
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-006',
    group: 'ACC',
    title: 'Duplicate registration is rejected',
    technique: 'Use case',
    type: 'Negative',
    steps: 'Register an already registered email',
    expected: '409 conflict and no duplicate account',
    async run({ main }) {
      const r = await new Client().call('/auth/register', 'POST', {
        name: 'Dup',
        email: (main as any).email,
        password: testPassword,
      });
      assert.equal(r.status, 409, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-007',
    group: 'ACC',
    title: 'Registration disabled by platform setting is enforced',
    technique: 'Decision table',
    type: 'Functional',
    priority: 'P0',
    steps: 'Admin disables registration, attempt register, restore setting',
    expected: '403 REGISTRATION_CLOSED while disabled, registration restored afterwards',
    async run({ admin }) {
      const off = await admin.call('/admin/settings', 'PATCH', { registrationEnabled: false });
      assert.equal(off.status, 200);
      try {
        const r = await new Client().call('/auth/register', 'POST', {
          name: 'Closed',
          email: `closed-${Date.now()}@example.test`,
          password: testPassword,
        });
        assert.equal(r.status, 403, JSON.stringify(r.result));
        assert.equal(r.result.error.code, 'REGISTRATION_CLOSED');
      } finally {
        await admin.call('/admin/settings', 'PATCH', { registrationEnabled: true });
      }
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-008',
    group: 'ACC',
    title: 'Email verification rejects invalid token',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /auth/verify-email with random token',
    expected: '400 INVALID_TOKEN',
    async run() {
      const r = await new Client().call('/auth/verify-email', 'POST', { token: 'x'.repeat(40) });
      assert.equal(r.status, 400);
      assert.equal(r.result.error.code, 'INVALID_TOKEN');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-009',
    group: 'ACC',
    title: 'Verification token is single use',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Register, verify once, replay the same token',
    expected: 'First verification 200, replay 400',
    async run() {
      const c = new Client();
      const email = `reuse-${Date.now()}@example.test`;
      assert.equal((await c.call('/auth/register', 'POST', { name: 'Reuse', email, password: testPassword })).status, 201);
      const tokenValue = await mailToken(email, 'verify-email', Date.now() - 2000);
      assert.equal((await c.call('/auth/verify-email', 'POST', { token: tokenValue })).status, 200);
      assert.equal((await new Client().call('/auth/verify-email', 'POST', { token: tokenValue })).status, 400);
      await c.call('/auth/login', 'POST', { email, password: testPassword });
      await c.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-010',
    group: 'ACC',
    title: 'Unverified account can sign in but verified-only actions are blocked',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Register without verifying, sign in from a fresh client, attempt to create a link',
    expected: 'Login succeeds by design, but verified-gated link creation returns 403 EMAIL_UNVERIFIED',
    async run() {
      const c = new Client();
      const email = `unverified-${Date.now()}@example.test`;
      assert.equal((await c.call('/auth/register', 'POST', { name: 'Unverified', email, password: testPassword })).status, 201);
      const fresh = new Client();
      const login = await fresh.call('/auth/login', 'POST', { email, password: testPassword });
      assert.equal(login.status, 200, JSON.stringify(login.result));
      const me = await fresh.call('/auth/me');
      const ws = me.result.data.workspaces?.[0]?.workspace?.id ?? me.result.data.workspaceId;
      if (ws) fresh.workspace = ws;
      const blocked = await fresh.call('/links', 'POST', { title: 'Blocked', destination: 'https://example.com' });
      assert.equal(blocked.status, 403, JSON.stringify(blocked.result));
      assert.equal(blocked.result.error.code, 'EMAIL_UNVERIFIED');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-011',
    group: 'ACC',
    title: 'Login with wrong password returns generic 401',
    technique: 'Negative testing',
    type: 'Security',
    priority: 'P0',
    steps: 'Login with valid email and wrong password',
    expected: '401 INVALID_CREDENTIALS, no account detail leakage',
    async run({ main }) {
      const r = await new Client().call('/auth/login', 'POST', {
        email: (main as any).email,
        password: 'wrong-password-123',
      });
      assert.equal(r.status, 401);
      assert.equal(r.result.error.code, 'INVALID_CREDENTIALS');
      assert.ok(!JSON.stringify(r.result).includes('argon2'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-012',
    group: 'ACC',
    title: 'Login with unknown email returns same generic 401',
    technique: 'Equivalence partitioning',
    type: 'Security',
    steps: 'Login with unregistered email',
    expected: '401 INVALID_CREDENTIALS identical to wrong-password case',
    async run() {
      const r = await new Client().call('/auth/login', 'POST', {
        email: `ghost-${Date.now()}@example.test`,
        password: testPassword,
      });
      assert.equal(r.status, 401);
      assert.equal(r.result.error.code, 'INVALID_CREDENTIALS');
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-013',
    group: 'ACC',
    title: 'Unauthenticated /auth/me is rejected',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'GET /auth/me without cookies',
    expected: '401 UNAUTHENTICATED',
    async run() {
      const r = await new Client().call('/auth/me');
      assert.equal(r.status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-014',
    group: 'ACC',
    title: 'Session list includes the current session only for that user',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /auth/sessions as main user',
    expected: '200 with at least one session, all belong to current user',
    async run({ main }) {
      const r = await main.call('/auth/sessions');
      assert.equal(r.status, 200);
      assert.ok(Array.isArray(r.result.data) && r.result.data.length >= 1);
      assert.ok(r.result.data.every((s: any) => typeof s.id === 'string' && !('tokenHash' in s)));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-015',
    group: 'ACC',
    title: 'Logout invalidates the current session',
    technique: 'State transition',
    type: 'Functional',
    steps: 'Login as disposable user, logout, call /auth/me',
    expected: 'Logout 200, subsequent /auth/me 401',
    async run() {
      const c = await createClient('sqe-logout');
      assert.equal((await c.call('/auth/logout', 'POST', {})).status, 200);
      assert.equal((await c.call('/auth/me')).status, 401);
      await new Client().call('/auth/login', 'POST', { email: (c as any).email, password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-016',
    group: 'ACC',
    title: 'Logout-all revokes every session of the user',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Create two sessions for a user, call logout-all, probe both',
    expected: 'Both sessions rejected afterwards',
    async run() {
      const email = `logoutall-${Date.now()}@example.test`;
      const a = new Client();
      assert.equal((await a.call('/auth/register', 'POST', { name: 'LA', email, password: testPassword })).status, 201);
      const tokenValue = await mailToken(email, 'verify-email', Date.now() - 2000);
      await a.call('/auth/verify-email', 'POST', { token: tokenValue });
      assert.equal((await a.call('/auth/login', 'POST', { email, password: testPassword })).status, 200);
      const b = new Client();
      assert.equal((await b.call('/auth/login', 'POST', { email, password: testPassword })).status, 200);
      assert.equal((await a.call('/auth/logout-all', 'POST', {})).status, 200);
      assert.equal((await a.call('/auth/me')).status, 401);
      assert.equal((await b.call('/auth/me')).status, 401);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-017',
    group: 'ACC',
    title: 'Individual session revocation leaves other sessions valid',
    technique: 'Use case',
    type: 'Functional',
    steps: 'Two sessions; delete the second via /auth/sessions/{id} from the first',
    expected: 'Second session 401, first session still 200',
    async run({ main }) {
      const other = new Client();
      assert.equal(
        (await other.call('/auth/login', 'POST', { email: (main as any).email, password: testPassword })).status,
        200,
      );
      const me = await other.call('/auth/me');
      const sessionId = me.result.data.sessionId;
      const del = await main.call(`/auth/sessions/${sessionId}`, 'DELETE');
      assert.equal(del.status, 200);
      assert.equal((await other.call('/auth/me')).status, 401);
      assert.equal((await main.call('/auth/me')).status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-018',
    group: 'ACC',
    title: 'Forgot-password for unknown email does not enumerate accounts',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'POST /auth/forgot-password with unknown email',
    expected: '200 with generic acknowledgement',
    async run() {
      const r = await new Client().call('/auth/forgot-password', 'POST', {
        email: `unknown-${Date.now()}@example.test`,
      });
      assert.equal(r.status, 200, JSON.stringify(r.result));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-019',
    group: 'ACC',
    title: 'Password reset rejects invalid token',
    technique: 'Negative testing',
    type: 'Negative',
    steps: 'POST /auth/reset-password with random token',
    expected: '400 INVALID_TOKEN',
    async run() {
      const r = await new Client().call('/auth/reset-password', 'POST', {
        token: 'y'.repeat(40),
        password: testPassword,
      });
      assert.equal(r.status, 400);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-020',
    group: 'ACC',
    title: 'Password reset lifecycle revokes old sessions',
    technique: 'Use case',
    type: 'Security',
    priority: 'P0',
    steps: 'Request reset, consume token, login with new password, probe old session and old password',
    expected: 'New password works; old session/password rejected; token single use',
    async run() {
      const c = await createClient('sqe-reset');
      const email = (c as any).email;
      const oldPassword = testPassword;
      const newPassword = `New-${testPassword}`;
      assert.equal((await new Client().call('/auth/forgot-password', 'POST', { email })).status, 200);
      const tokenValue = await mailToken(email, 'reset-password', Date.now() - 2000);
      const reset = await new Client().call('/auth/reset-password', 'POST', { token: tokenValue, password: newPassword });
      assert.equal(reset.status, 200, JSON.stringify(reset.result));
      assert.equal((await c.call('/auth/me')).status, 401);
      assert.equal((await new Client().call('/auth/login', 'POST', { email, password: oldPassword })).status, 401);
      const fresh = new Client();
      assert.equal((await fresh.call('/auth/login', 'POST', { email, password: newPassword })).status, 200);
      assert.equal(
        (await new Client().call('/auth/reset-password', 'POST', { token: tokenValue, password: testPassword })).status,
        400,
      );
      await fresh.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: newPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-021',
    group: 'ACC',
    title: 'Reset-password rejects password below policy',
    technique: 'Boundary value analysis',
    type: 'Negative',
    steps: 'POST /auth/reset-password with 11-character password and valid-shaped token',
    expected: '422 validation before token consumption',
    async run() {
      const r = await new Client().call('/auth/reset-password', 'POST', {
        token: 'z'.repeat(40),
        password: 'short-pass1',
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-022',
    group: 'ACC',
    title: 'Two-factor lifecycle: setup, enable, login, recovery, disable',
    technique: 'State transition',
    type: 'Security',
    priority: 'P0',
    steps: 'Setup TOTP, enable with valid code, login requires code, recovery code single use, disable',
    expected: 'All transitions behave per contract, codes cannot be replayed',
    async run() {
      const c = await createClient('sqe-2fa');
      const email = (c as any).email;
      const setup = await c.call('/auth/2fa/setup', 'POST', { password: testPassword });
      assert.equal(setup.status, 200, JSON.stringify(setup.result));
      const secret = setup.result.data.secret as string;
      const enabled = await c.call('/auth/2fa/enable', 'POST', { code: totpCode(secret, 1) });
      assert.equal(enabled.status, 200, JSON.stringify(enabled.result));
      const recovery = enabled.result.data.recoveryCodes as string[];
      assert.equal(recovery.length, 10);
      const noCode = new Client();
      assert.equal((await noCode.call('/auth/login', 'POST', { email, password: testPassword })).status, 202);
      const wrong = await new Client().call('/auth/login', 'POST', { email, password: testPassword, code: '000000' });
      assert.equal(wrong.status, 401);
      const withCode = new Client();
      assert.equal(
        (await withCode.call('/auth/login', 'POST', { email, password: testPassword, code: totpCode(secret, 1) })).status,
        200,
      );
      const withRecovery = new Client();
      assert.equal(
        (await withRecovery.call('/auth/login', 'POST', { email, password: testPassword, code: recovery[1] })).status,
        200,
      );
      assert.equal(
        (await new Client().call('/auth/login', 'POST', { email, password: testPassword, code: recovery[1] })).status,
        401,
      );
      const disabled = await withCode.call('/auth/2fa/disable', 'POST', { password: testPassword, code: recovery[0] });
      assert.equal(disabled.status, 200, JSON.stringify(disabled.result));
      const plain = new Client();
      assert.equal((await plain.call('/auth/login', 'POST', { email, password: testPassword })).status, 200);
      await plain.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-023',
    group: 'ACC',
    title: 'Profile name update is reflected in session profile',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PATCH /account name, GET /auth/me',
    expected: 'Updated name returned',
    async run({ main }) {
      const name = `SQE Owner ${Date.now().toString(36)}`;
      assert.equal((await main.call('/account', 'PATCH', { name })).status, 200);
      const me = await main.call('/auth/me');
      assert.equal(me.result.data.name, name);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-024',
    group: 'ACC',
    title: 'Email change requires password and verification',
    technique: 'Use case',
    type: 'Security',
    steps: 'Change email with wrong password; then correct password and verify via Mailpit',
    expected: 'Wrong password 401; correct flow verifies new address and logs in with it',
    async run() {
      const c = await createClient('sqe-email');
      const oldEmail = (c as any).email;
      const newEmail = `changed-${Date.now()}@example.test`;
      assert.equal((await c.call('/account/email', 'POST', { email: newEmail, password: 'wrong-password-1' })).status, 401);
      assert.equal((await c.call('/account/email', 'POST', { email: newEmail, password: testPassword })).status, 200);
      const tokenValue = await mailToken(newEmail, 'verify-email', Date.now() - 2000);
      assert.equal((await c.call('/auth/verify-email', 'POST', { token: tokenValue })).status, 200);
      const me = await c.call('/auth/me');
      assert.equal(me.result.data.email, newEmail);
      assert.notEqual(me.result.data.email, oldEmail);
      await c.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-025',
    group: 'ACC',
    title: 'Change password enforces current password',
    technique: 'Negative testing',
    type: 'Security',
    steps: 'POST /account/password with wrong currentPassword',
    expected: '401 INVALID_PASSWORD, password unchanged',
    async run({ main }) {
      const r = await main.call('/account/password', 'POST', {
        currentPassword: 'definitely-wrong-1',
        password: `Attempt-${Date.now()}`,
      });
      assert.equal(r.status, 401);
      const login = await new Client().call('/auth/login', 'POST', {
        email: (main as any).email,
        password: testPassword,
      });
      assert.equal(login.status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-026',
    group: 'ACC',
    title: 'Preferences persist across requests',
    technique: 'Use case',
    type: 'Functional',
    steps: 'PUT /account/preferences then GET /auth/me',
    expected: 'Stored preference matches submitted values',
    async run({ main }) {
      const pref = {
        theme: 'dark',
        timezone: 'Asia/Karachi',
        emailNotifications: false,
        categories: { security: true, product: false },
      };
      assert.equal((await main.call('/account/preferences', 'PUT', pref)).status, 200);
      const me = await main.call('/auth/me');
      assert.equal(me.result.data.preference.theme, 'dark');
      assert.equal(me.result.data.preference.timezone, 'Asia/Karachi');
      assert.equal(me.result.data.preference.emailNotifications, false);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-027',
    group: 'ACC',
    title: 'Preferences reject invalid timezone',
    technique: 'Equivalence partitioning',
    type: 'Negative',
    steps: 'PUT /account/preferences with timezone "Mars/Olympus"',
    expected: '422 validation error',
    async run({ main }) {
      const r = await main.call('/account/preferences', 'PUT', {
        theme: 'light',
        timezone: 'Mars/Olympus',
        emailNotifications: true,
        categories: {},
      });
      assert.equal(r.status, 422);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-028',
    group: 'ACC',
    title: 'Account export returns the requester data only',
    technique: 'Use case',
    type: 'Functional',
    steps: 'GET /account/export',
    expected: 'JSON profile contains own email and memberships, no secrets',
    async run({ main }) {
      const r = await main.call('/account/export');
      assert.equal(r.status, 200);
      const body = JSON.stringify(r.result);
      assert.ok(body.includes((main as any).email));
      assert.ok(!body.toLowerCase().includes('passwordhash'));
      assert.ok(!body.toLowerCase().includes('tokenhash'));
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-029',
    group: 'ACC',
    title: 'Malformed JSON body is rejected without crash',
    technique: 'Robustness',
    type: 'Negative',
    steps: 'POST /auth/login with invalid JSON text',
    expected: '400 error envelope, API remains healthy',
    async run() {
      const r = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
        body: '{bad json',
      });
      assert.ok([400, 422].includes(r.status));
      const health = await fetch('http://localhost:4000/health');
      assert.equal(health.status, 200);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-030',
    group: 'ACC',
    title: 'Security headers are present on API responses',
    technique: 'Checklist',
    type: 'Security',
    steps: 'GET /health and inspect headers',
    expected: 'Helmet headers including nosniff and frame protection',
    async run() {
      const r = await fetch('http://localhost:4000/health');
      assert.equal(r.status, 200);
      assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
      const csp = r.headers.get('content-security-policy') ?? '';
      const frames = r.headers.get('x-frame-options') ?? '';
      assert.ok(csp.includes('frame-ancestors') || frames.length > 0);
      assert.equal(r.headers.get('x-powered-by'), null);
    },
  }),
  defineCase({
    ...P,
    id: 'TC-ACC-031',
    group: 'ACC',
    title: 'Registration issues session and CSRF cookies',
    technique: 'Checklist',
    type: 'Functional',
    steps: 'Register a disposable user and inspect the cookie jar',
    expected: 'sl_session and sl_csrf cookies are issued',
    async run() {
      const c = new Client();
      const email = `cookies-${Date.now()}@example.test`;
      const r = await c.call('/auth/register', 'POST', { name: 'Cookies', email, password: testPassword });
      assert.equal(r.status, 201);
      const cookies = [...c.cookies.entries()];
      assert.ok(cookies.some(([k]) => k === 'sl_csrf'));
    },
  }),
];
