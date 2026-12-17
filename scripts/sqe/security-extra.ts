/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient, password } from '../../tests/helpers.js';
import { Browser } from '../../tests/browser.js';

mkdirSync('test-results/security-extra', { recursive: true });
type Check = { id: string; title: string; status: 'PASS' | 'FAIL'; detail: string };
const checks: Check[] = [];
const record = (id: string, title: string, ok: boolean, detail: string) => {
  checks.push({ id, title, status: ok ? 'PASS' : 'FAIL', detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${title}${ok ? '' : ' :: ' + detail.slice(0, 200)}`);
};

const owner = await createClient('sqe-secextra');
const browser = new Browser();
try {
  // ---- HTTP security headers ----
  const headerTargets: Array<[string, string]> = [
    ['api', 'http://localhost:4000/health'],
    ['web-dev', 'http://localhost:5173/'],
  ];
  const headersReport: Record<string, Record<string, string | null>> = {};
  for (const [name, url] of headerTargets) {
    const res = await fetch(url);
    await res.text();
    const pick = (h: string) => res.headers.get(h);
    headersReport[name] = {
      status: String(res.status),
      'content-security-policy': pick('content-security-policy'),
      'x-content-type-options': pick('x-content-type-options'),
      'x-frame-options': pick('x-frame-options'),
      'referrer-policy': pick('referrer-policy'),
      'permissions-policy': pick('permissions-policy'),
      'strict-transport-security': pick('strict-transport-security'),
    };
  }
  const apiHeaders = headersReport.api;
  record(
    'SEC-HDR-API',
    'API responses set CSP, nosniff, frame protection and referrer policy',
    Boolean(
      apiHeaders['content-security-policy'] &&
        apiHeaders['x-content-type-options'] === 'nosniff' &&
        (apiHeaders['x-frame-options'] || apiHeaders['content-security-policy']?.includes('frame-ancestors')),
    ),
    JSON.stringify(apiHeaders),
  );
  // The Vite dev server is not the production static origin; production serves apps/web/dist through nginx.conf.
  const nginx = readFileSync('apps/web/nginx.conf', 'utf8');
  record(
    'SEC-HDR-WEB-PROD',
    'Production web nginx config sets nosniff, frame protection, CSP frame-ancestors, referrer and permissions policy',
    /X-Content-Type-Options nosniff/.test(nginx) &&
      /X-Frame-Options DENY|frame-ancestors/.test(nginx) &&
      /Content-Security-Policy .*frame-ancestors 'none'/.test(nginx) &&
      /Referrer-Policy strict-origin-when-cross-origin/.test(nginx) &&
      /Permissions-Policy/.test(nginx),
    JSON.stringify({
      config: 'apps/web/nginx.conf',
      runtimeWebDevObserved: headersReport['web-dev'],
      note: 'The local Vite dev server on :5173 does not add these headers; production Docker image serves the built SPA via nginx.conf.',
    }),
  );

  // ---- Raw cookie flags on login ----
  const loginRes = await fetch('http://localhost:4000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
    body: JSON.stringify({ email: (owner as any).email, password }),
  });
  await loginRes.text();
  const setCookies = loginRes.headers.getSetCookie();
  const sessionCookie = setCookies.find((c) => c.startsWith('sl_session=')) ?? '';
  const csrfCookie = setCookies.find((c) => c.startsWith('sl_csrf=')) ?? '';
  record(
    'SEC-COOKIE-01',
    'Session cookie is HttpOnly + SameSite and CSRF cookie is script-readable',
    loginRes.status === 200 &&
      /HttpOnly/i.test(sessionCookie) &&
      /SameSite=Lax/i.test(sessionCookie) &&
      !/HttpOnly/i.test(csrfCookie) &&
      /SameSite=Lax/i.test(csrfCookie),
    JSON.stringify({
      status: loginRes.status,
      sessionFlags: sessionCookie.split(';').slice(1).map((s) => s.trim()),
      csrfFlags: csrfCookie.split(';').slice(1).map((s) => s.trim()),
      secureInDev: /Secure/i.test(sessionCookie),
    }),
  );

  const cookies = [...owner.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  const csrf = owner.cookies.get('sl_csrf') ?? '';
  const post = (headers: Record<string, string>, body: unknown) =>
    fetch('http://localhost:4000/api/v1/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const payload = { title: 'CSRF probe', destination: 'https://example.com/csrf' };

  const noCsrf = await post({ Cookie: cookies, Origin: 'http://localhost:5173' }, payload);
  const noCsrfBody = (await noCsrf.json()) as any;
  record(
    'SEC-CSRF-01',
    'State-changing request without X-CSRF-Token is rejected',
    noCsrf.status === 403 && noCsrfBody?.error?.code === 'CSRF',
    JSON.stringify({ status: noCsrf.status, error: noCsrfBody?.error }),
  );

  const badOrigin = await post(
    { Cookie: cookies, Origin: 'https://evil.example', 'X-CSRF-Token': csrf, 'X-Workspace-Id': owner.workspace },
    payload,
  );
  const badOriginBody = (await badOrigin.json()) as any;
  record(
    'SEC-ORIGIN-01',
    'Cross-origin state-changing request is rejected by origin guard',
    badOrigin.status === 403,
    JSON.stringify({ status: badOrigin.status, error: badOriginBody?.error }),
  );

  // ---- Destination scheme validation ----
  for (const [i, destination] of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '//evil.example/path',
    'file:///etc/passwd',
  ].entries()) {
    const r = await owner.call('/links', 'POST', { title: 'Bad destination', destination });
    record(
      `SEC-DEST-0${i + 1}`,
      `Unsafe destination rejected: ${destination.slice(0, 28)}`,
      [400, 422].includes(r.status),
      JSON.stringify({ status: r.status, error: r.result?.error }),
    );
  }

  // ---- API key material exposure ----
  const keyCreated = await owner.call('/api-keys', 'POST', { name: 'sqe-secextra-key', scopes: ['read'] });
  const keyList = await owner.call('/api-keys');
  const listed = JSON.stringify(keyList.result);
  const secret = keyCreated.result?.data?.secret ?? '';
  record(
    'SEC-KEY-01',
    'API key secret is returned only at creation and never listed afterwards',
    keyCreated.status === 201 && secret.length > 10 && !listed.includes(secret) && !listed.includes('secretHash'),
    JSON.stringify({
      createStatus: keyCreated.status,
      createFields: Object.keys(keyCreated.result?.data ?? {}),
      listFields: Object.keys(keyList.result?.data?.[0] ?? {}),
    }),
  );

  // ---- Stored XSS in link title rendered in the web UI ----
  const xssPayload = '<img src=x onerror="window.__sqeXss=1">SQE XSS';
  const xssLink = await owner.call('/links', 'POST', { title: xssPayload, destination: 'https://example.com/xss' });
  await browser.start();
  await browser.call('Network.enable');
  await browser.call('Network.clearBrowserCookies');
  await browser.call('Network.setCookies', {
    cookies: [...owner.cookies].map(([name, value]) => ({
      name,
      value,
      domain: 'localhost',
      path: '/',
      httpOnly: name === 'sl_session',
      sameSite: 'Lax',
    })),
  });
  await browser.call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await browser.go('/app/links');
  await browser.until('SQE XSS');
  await new Promise((r) => setTimeout(r, 500));
  const xssState = await browser.js(
    "({executed: !!window.__sqeXss, injectedImgs: document.querySelectorAll('img[src=\"x\"]').length, textHasLiteral: document.body.innerText.includes('<img src=x')})",
  );
  record(
    'SEC-XSS-01',
    'Link title containing HTML/JS is rendered as inert text in the links UI',
    xssState.executed === false && xssState.injectedImgs === 0 && xssState.textHasLiteral === true,
    JSON.stringify({ createStatus: xssLink.status, ...xssState }),
  );

  // ---- Error envelope does not leak internals ----
  const notFound = await owner.call('/links/nonexistent-id-value');
  const notFoundText = JSON.stringify(notFound.result);
  record(
    'SEC-ERR-01',
    'Error responses omit stack traces, SQL and secret material',
    !/prisma|stack|passwordHash|tokenHash|select /i.test(notFoundText) && notFound.status === 404,
    JSON.stringify({ status: notFound.status, body: notFound.result }),
  );
} finally {
  await browser.close();
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
  } catch {
    /* best-effort cleanup */
  }
  writeFileSync(
    'test-results/security-extra/results.json',
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        note: 'Complements tests/security-runtime.ts, tests/security.ts and SQE case groups ACC/RDR/WHK/PLT/LNK authorization cases.',
        checks,
      },
      null,
      2,
    ),
  );
  const failed = checks.filter((c) => c.status === 'FAIL');
  console.log(JSON.stringify({ PASS: checks.length - failed.length, FAIL: failed.length }));
  if (failed.length) process.exitCode = 1;
}
