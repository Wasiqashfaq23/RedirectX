/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient, password } from '../../tests/helpers.js';
import { Browser } from '../../tests/browser.js';
import { waitFor } from '../../tests/runtime.js';

const OUT = 'docs/evidence/screenshots';
mkdirSync(OUT, { recursive: true });
mkdirSync('test-results/compat', { recursive: true });

type Row = {
  id: string;
  viewport: string;
  width: number;
  height: number;
  page: string;
  route: string;
  overflow: boolean;
  scrollWidth: number;
  innerWidth: number;
  heading: string | null;
  status: 'PASS' | 'FAIL';
  note?: string;
};
const rows: Row[] = [];
const browser = new Browser();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const owner = await createClient('sqe-compat');

async function shot(name: string) {
  await sleep(300);
  const r = await browser.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  return `${OUT}/${name}.png`;
}

async function visit(id: string, viewport: string, width: number, height: number, page: string, route: string, expect: string) {
  try {
    await browser.call('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: width < 768 ? 2 : 1,
      mobile: width < 768,
    });
    await browser.go(route);
    await browser.until(expect);
    await sleep(250);
    const m = await browser.js(
      '({sw:document.documentElement.scrollWidth, iw:window.innerWidth, h:document.querySelector(\'h1\')?.textContent?.trim() ?? null})',
    );
    const overflow = Number(m.sw) > Number(m.iw) + 1;
    rows.push({
      id,
      viewport,
      width,
      height,
      page,
      route,
      overflow,
      scrollWidth: Number(m.sw),
      innerWidth: Number(m.iw),
      heading: m.h,
      status: overflow ? 'FAIL' : 'PASS',
      ...(overflow ? { note: `horizontal overflow ${m.sw} > ${m.iw}` } : {}),
    });
    console.log(`${overflow ? 'FAIL' : 'PASS'} ${id} ${viewport} ${route} sw=${m.sw} iw=${m.iw}`);
  } catch (e: any) {
    rows.push({
      id,
      viewport,
      width,
      height,
      page,
      route,
      overflow: false,
      scrollWidth: 0,
      innerWidth: width,
      heading: null,
      status: 'FAIL',
      note: e?.message ?? String(e),
    });
    console.log(`FAIL ${id} ${viewport} ${route} :: ${e?.message ?? e}`);
  }
}

try {
  const link = await owner.call('/links', 'POST', {
    destination: 'https://example.com/compat',
    title: 'Compatibility seeded link',
  });
  assert.equal(link.status, 201);
  const linkId = link.result.data.id;

  await browser.start();
  await browser.call('Network.enable');
  await browser.call('Network.clearBrowserCookies');

  const viewports: Array<[string, number, number]> = [
    ['mobile-375x812', 375, 812],
    ['tablet-768x1024', 768, 1024],
    ['small-desktop-1024x768', 1024, 768],
    ['desktop-1440x900', 1440, 900],
    ['wide-1920x1080', 1920, 1080],
  ];
  for (const [vp, w, h] of viewports) {
    await visit(`COMPAT-PUBLIC-${vp}`, vp, w, h, 'landing', '/', 'ScaleLink');
    await visit(`COMPAT-LOGIN-${vp}`, vp, w, h, 'login', '/login', 'Sign in');
  }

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

  for (const [vp, w, h] of viewports) {
    await visit(`COMPAT-DASH-${vp}`, vp, w, h, 'dashboard', '/app', 'Overview');
    await visit(`COMPAT-LINKS-${vp}`, vp, w, h, 'links', '/app/links', 'Compatibility seeded link');
    await visit(`COMPAT-DETAIL-${vp}`, vp, w, h, 'link-detail', `/app/links/${linkId}`, 'Compatibility seeded link');
    await visit(`COMPAT-SETTINGS-${vp}`, vp, w, h, 'settings', '/app/settings', 'Personal profile');
    await visit(`COMPAT-TEAM-${vp}`, vp, w, h, 'team', '/app/team', 'Team');
    await visit(`COMPAT-ANALYTICS-${vp}`, vp, w, h, 'analytics', '/app/analytics', 'Analytics');
  }

  // Evidence screenshots at boundary widths + dark color scheme.
  await browser.call('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await browser.go('/app/links');
  await browser.until('Compatibility seeded link');
  const mobileShot = await shot('21-compat-mobile-links');
  await browser.go('/');
  await browser.until('ScaleLink');
  const mobileLandingShot = await shot('22-compat-mobile-landing');

  await browser.call('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  await browser.go('/app/links');
  await browser.until('Compatibility seeded link');
  const tabletShot = await shot('23-compat-tablet-links');

  await browser.call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await browser.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await browser.go('/app');
  await browser.until('Overview');
  await waitFor(async () => Boolean(await browser.js("document.documentElement.classList.contains('dark')")));
  const darkApplied = await browser.js(
    "({dark:document.documentElement.classList.contains('dark'), bg:getComputedStyle(document.body).backgroundColor})",
  );
  const darkShot = await shot('24-compat-dark-dashboard');
  await browser.call('Emulation.setEmulatedMedia', { features: [] });

  writeFileSync(
    'test-results/compat/results.json',
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        browser: 'Google Chrome (headless) via CDP: ' + (await browser.js('navigator.userAgent')),
        engineCoverage: {
          chromium: 'EXECUTED',
          firefox: 'NOT EXECUTED — Firefox/Gecko binary is not installed in this environment',
        },
        darkScheme: { ...darkApplied, status: darkApplied.dark ? 'PASS' : 'FAIL', evidence: darkShot },
        screenshots: [mobileShot, mobileLandingShot, tabletShot, darkShot],
        rows,
      },
      null,
      2,
    ),
  );
  const failed = rows.filter((r) => r.status === 'FAIL');
  console.log(
    JSON.stringify({
      checks: rows.length,
      PASS: rows.length - failed.length,
      FAIL: failed.length,
      darkScheme: darkApplied.dark ? 'PASS' : 'FAIL',
    }),
  );
  if (failed.length || !darkApplied.dark) process.exitCode = 1;
} finally {
  await browser.close();
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
  } catch {
    /* best-effort cleanup */
  }
}
