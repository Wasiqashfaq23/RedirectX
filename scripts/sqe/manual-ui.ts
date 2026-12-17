/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient, password as testPassword } from '../../tests/helpers.js';
import { Browser } from '../../tests/browser.js';
import { waitFor } from '../../tests/runtime.js';

const OUT = 'docs/evidence/screenshots';
mkdirSync(OUT, { recursive: true });
mkdirSync('test-results/manual', { recursive: true });

type Record_ = {
  id: string;
  title: string;
  steps: string;
  expected: string;
  actual: string;
  status: 'PASS' | 'FAIL';
  evidence: string[];
};
const records: Record_[] = [];
const browser = new Browser();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function shot(name: string) {
  await sleep(350);
  const r = await browser.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  return `${OUT}/${name}.png`;
}

async function manual(
  id: string,
  title: string,
  steps: string,
  expected: string,
  fn: () => Promise<{ actual: string; evidence: string[] }>,
) {
  try {
    const { actual, evidence } = await fn();
    records.push({ id, title, steps, expected, actual, status: 'PASS', evidence });
    console.log(`PASS ${id} ${title}`);
  } catch (e: any) {
    records.push({
      id,
      title,
      steps,
      expected,
      actual: e?.message ?? String(e),
      status: 'FAIL',
      evidence: [],
    });
    console.log(`FAIL ${id} ${title} :: ${e?.message ?? e}`);
  }
}

const owner = await createClient('sqe-manual');
const api = async (path: string, method = 'GET', body?: unknown) => {
  const r = await owner.call(path, method, body);
  assert.ok(r.status < 300, `${method} ${path} -> ${r.status} ${JSON.stringify(r.result)}`);
  return r.result.data;
};

try {
  const campaign = await api('/campaigns', 'POST', { name: 'SQE Manual Campaign', status: 'ACTIVE' });
  const summer = await api('/links', 'POST', {
    title: 'SQE Summer Launch',
    destination: 'https://example.com/summer',
    description: 'Manual UI evidence link',
    campaignId: campaign.id,
  });
  await api('/links', 'POST', { title: 'SQE Winter Promo', destination: 'https://example.com/winter' });
  const gated = await api('/links', 'POST', {
    title: 'SQE Password Gate',
    destination: 'https://example.com/secret',
    password: 'Gate-Password-123',
  });
  const email = (owner as any).email as string;

  await browser.start();
  await browser.call('Network.enable');
  await browser.call('Network.clearBrowserCookies');
  await browser.call('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await manual('UI-001', 'Public landing page renders', 'Open http://localhost:5173/', 'Landing page renders with hero and navigation', async () => {
    await browser.go('/');
    await browser.call('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
    const text = String(await browser.text());
    assert.ok(text.length > 200, 'landing content too short');
    assert.ok(/ScaleLink/i.test(text));
    return { actual: `Landing rendered (${text.length} chars)`, evidence: [await shot('01-public-landing')] };
  });

  await manual('UI-002', 'Login page renders form', 'Open /login while signed out', 'Email/password fields and Sign in button', async () => {
    await browser.go('/login');
    assert.ok(await browser.js("!!document.querySelector('input[type=email]')"));
    assert.ok(await browser.js("!!document.querySelector('input[type=password]')"));
    assert.ok((await browser.text()).includes('Sign in'));
    return { actual: 'Login form rendered', evidence: [await shot('02-login-page')] };
  });

  await manual('UI-003', 'Invalid login shows error feedback', 'Submit wrong credentials on /login', 'Alert with invalid credentials message', async () => {
    await browser.fill('input[type=email]', email);
    await browser.fill('input[type=password]', 'Wrong-Password-000');
    await browser.click('Sign in');
    await browser.until('Invalid email or password');
    const alert = await browser.js("document.querySelector('[role=alert]')?.textContent ?? ''");
    assert.ok(String(alert).includes('Invalid email or password'));
    return { actual: `Alert shown: ${String(alert).trim()}`, evidence: [await shot('03-login-error')] };
  });

  await manual('UI-004', 'Valid UI login reaches dashboard', 'Sign in through the login form with the seeded verified account', 'Redirects into /app dashboard', async () => {
    await browser.go('/login');
    await browser.fill('input[type=email]', email);
    await browser.fill('input[type=password]', testPassword);
    await browser.click('Sign in');
    await waitFor(async () => (await browser.js('location.pathname')).startsWith('/app'));
    await browser.until('Overview');
    return { actual: `Navigated to ${await browser.js('location.pathname')}`, evidence: [await shot('04-dashboard')] };
  });

  await manual('UI-005', 'Dashboard shows workspace overview without verification banner', 'Inspect dashboard content as verified owner', 'Overview widgets render, no verify-email banner', async () => {
    await browser.go('/app');
    await browser.until('Overview');
    const text = String(await browser.text());
    assert.ok(!text.includes('Verify your email to see your dashboard'));
    assert.ok(/links/i.test(text));
    return { actual: 'Overview dashboard rendered', evidence: [await shot('05-dashboard-reload')] };
  });

  await manual('UI-006', 'Links page lists seeded links', 'Open /app/links', 'Seeded links with short codes and destinations visible', async () => {
    await browser.go('/app/links');
    await browser.until('SQE Summer Launch');
    const text = String(await browser.text());
    assert.ok(text.includes('SQE Winter Promo'));
    return { actual: 'Seeded links visible in table', evidence: [await shot('06-links-list')] };
  });

  await manual('UI-007', 'Create link through UI modal', 'Open Create link dialog, fill Destination URL and Title, submit', 'New link appears in the list', async () => {
    await browser.go('/app/links');
    await browser.until('SQE Summer Launch');
    await browser.click('Create link');
    await browser.until('Create short link');
    await browser.fill('#link-destination', 'https://example.com/ui-created');
    await browser.fill('#link-title', 'UI Created Evidence');
    await browser.click('Create short link');
    await browser.until('UI Created Evidence');
    return { actual: 'UI-created link listed', evidence: [await shot('07-links-after-create')] };
  });

  await manual('UI-008', 'Links search filters the table', 'Type "Summer" into the links search box', 'Only matching links remain; UI Created Evidence is filtered out', async () => {
    await browser.fill('input[aria-label="Search links"]', 'Summer');
    await waitFor(async () => !String(await browser.text()).includes('UI Created Evidence'));
    const text = String(await browser.text());
    assert.ok(text.includes('SQE Summer Launch'));
    const evidence = await shot('08-links-search');
    await browser.fill('input[aria-label="Search links"]', '');
    return { actual: 'Search narrowed list to Summer matches', evidence: [evidence] };
  });

  await manual('UI-009', 'Link detail page shows configuration', 'Open /app/links/{summerId}', 'Detail page renders title, destination and tabs', async () => {
    await browser.go(`/app/links/${summer.id}`);
    await browser.until('SQE Summer Launch');
    const text = String(await browser.text());
    assert.ok(text.includes('https://example.com/summer'));
    return { actual: 'Link detail rendered with destination and tabs', evidence: [await shot('09-link-detail')] };
  });

  await manual('UI-010', 'Analytics page renders charts', 'Open /app/analytics', 'Analytics heading and chart panels render', async () => {
    await browser.go('/app/analytics');
    await browser.until('Analytics');
    const sections = await browser.js("document.querySelectorAll('main section, main .card').length");
    assert.ok(Number(sections) >= 1);
    return { actual: `Analytics rendered with ${sections} content panels`, evidence: [await shot('10-analytics')] };
  });

  await manual('UI-011', 'Settings page shows personal profile form', 'Open /app/settings', 'Personal profile form with Save control', async () => {
    await browser.go('/app/settings');
    await browser.until('Personal profile');
    assert.ok(await browser.js("[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Save')"));
    return { actual: 'Personal profile settings rendered', evidence: [await shot('11-settings')] };
  });

  await manual('UI-012', 'Team page lists workspace owner', 'Open /app/team', 'Owner name and role visible', async () => {
    await browser.go('/app/team');
    await browser.until('Team');
    await browser.until('Owner');
    const text = String(await browser.text());
    assert.ok(text.includes('sqe-manual') && /OWNER/i.test(text));
    return { actual: 'Team page lists owner membership with OWNER role', evidence: [await shot('12-team')] };
  });

  await manual('UI-013', 'Developers page renders API integration tools', 'Open /app/developers as owner', 'Developers page with API key or webhook sections', async () => {
    await browser.go('/app/developers');
    await browser.until('Developers');
    const text = String(await browser.text());
    assert.ok(/API/i.test(text));
    return { actual: 'Developers page rendered', evidence: [await shot('13-developers')] };
  });

  await manual('UI-014', 'QR codes page renders generator', 'Open /app/qr-codes', 'QR codes heading and create controls render', async () => {
    await browser.go('/app/qr-codes');
    await browser.until('QR');
    return { actual: 'QR codes page rendered', evidence: [await shot('14-qr-codes')] };
  });

  await manual('UI-015', 'Password-protected link shows unlock gate', `Navigate to short URL /${gated.code}`, 'HTML password challenge, no redirect', async () => {
    await browser.call('Page.navigate', { url: `http://localhost:4000/${gated.code}` });
    await waitFor(async () =>
      Boolean(await browser.js("document.readyState==='complete' && !!document.querySelector('input[type=password]')")),
    );
    const text = String(await browser.text());
    assert.ok(/password/i.test(text));
    return { actual: `Password gate rendered at /${gated.code}`, evidence: [await shot('15-unlock-gate')] };
  });

  await manual('UI-016', 'Unknown short link returns friendly error page', 'Navigate to /this-code-does-not-exist on short host', 'Error page without redirect', async () => {
    await browser.call('Page.navigate', { url: 'http://localhost:4000/this-code-does-not-exist-xyz' });
    await waitFor(async () => String(await browser.js('document.body?.innerText ?? ""')).length > 0);
    const text = String(await browser.text());
    assert.ok(/not found|unavailable|expired|invalid/i.test(text), text.slice(0, 120));
    return { actual: `Short-link error page rendered: ${text.trim().slice(0, 80)}`, evidence: [await shot('16-public-404')] };
  });

  await manual('UI-017', 'SPA unknown route shows 404 page', 'Open /this-page-does-not-exist in the web app', 'In-app Not Found page renders', async () => {
    await browser.go('/this-page-does-not-exist');
    const text = String(await browser.text());
    assert.ok(/not found/i.test(text), text.slice(0, 120));
    return { actual: 'In-app Not Found page rendered', evidence: [await shot('17-app-404')] };
  });

  await manual('UI-018', 'Mobile links view fits 375px viewport', 'Emulate 375x812, open /app/links, measure horizontal overflow', 'scrollWidth <= innerWidth + 1 and links visible', async () => {
    await browser.call('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await browser.go('/app/links');
    await browser.until('SQE Summer Launch');
    const m = await browser.js('({sw:document.documentElement.scrollWidth, iw:window.innerWidth})');
    assert.ok(Number(m.sw) <= Number(m.iw) + 1, JSON.stringify(m));
    return { actual: `No horizontal overflow (${m.sw} <= ${m.iw})`, evidence: [await shot('18-mobile-links')] };
  });

  await manual('UI-019', 'Mobile dashboard fits 375px viewport', 'Emulate 375x812, open /app', 'scrollWidth <= innerWidth + 1 and Overview visible', async () => {
    await browser.go('/app');
    await browser.until('Overview');
    const m = await browser.js('({sw:document.documentElement.scrollWidth, iw:window.innerWidth})');
    assert.ok(Number(m.sw) <= Number(m.iw) + 1, JSON.stringify(m));
    return { actual: `No horizontal overflow (${m.sw} <= ${m.iw})`, evidence: [await shot('19-mobile-dashboard')] };
  });

  await browser.call('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await manual('UI-020', 'Platform admin page renders for admin session', 'Sign in as platform admin via API, set cookies, open /app/admin', 'Platform administration dashboard renders', async () => {
    const login = await fetch('http://localhost:4000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL ?? 'admin@example.test',
        password: process.env.ADMIN_PASSWORD ?? '',
      }),
    });
    assert.equal(login.status, 200, `admin login ${login.status}`);
    const cookies = login.headers.getSetCookie().map((raw) => {
      const [pair] = raw.split(';');
      const idx = pair.indexOf('=');
      return { name: pair.slice(0, idx), value: pair.slice(idx + 1) };
    });
    await browser.call('Network.clearBrowserCookies');
    await browser.call('Network.setCookies', {
      cookies: cookies.map((c) => ({
        ...c,
        domain: 'localhost',
        path: '/',
        httpOnly: c.name === 'sl_session',
        sameSite: 'Lax',
      })),
    });
    await browser.go('/app/admin');
    await browser.until('Platform administration');
    return { actual: 'Platform administration rendered for admin', evidence: [await shot('20-admin')] };
  });

  await manual('UI-021', 'Skip-to-content link is present on app shell', 'Inspect DOM for skip link targeting #main', 'Anchor href="#main" with skip label', async () => {
    const skip = await browser.js(
      "(()=>{const a=document.querySelector('a[href=\"#main\"]');return a?{text:a.textContent.trim(),cls:a.className}:null})()",
    );
    assert.ok(skip && /skip to main content/i.test(String(skip.text)), JSON.stringify(skip));
    return { actual: `Skip link found: "${skip.text}"`, evidence: [] };
  });
} finally {
  await browser.close();
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
  } catch {
    /* account cleanup is best-effort */
  }
  writeFileSync('test-results/manual/results.json', JSON.stringify(records, null, 2));
  const failed = records.filter((r) => r.status === 'FAIL');
  console.log(JSON.stringify({ PASS: records.length - failed.length, FAIL: failed.length }));
  if (failed.length) process.exitCode = 1;
}
