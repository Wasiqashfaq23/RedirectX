/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API/axe envelopes are asserted at runtime. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient, password } from '../../tests/helpers.js';
import { Browser } from '../../tests/browser.js';

const AXE_PATH = process.env.AXE_PATH ?? '/tmp/opencode/axe/package/axe.min.js';
const axeSource = readFileSync(AXE_PATH, 'utf8');
mkdirSync('test-results/a11y', { recursive: true });

type Violation = {
  id: string;
  impact: string | null;
  description: string;
  help: string;
  wcag: string[];
  nodeCount: number;
  sampleTargets: string[];
};
type PageResult = {
  id: string;
  route: string;
  title: string;
  violations: Violation[];
  counts: { critical: number; serious: number; moderate: number; minor: number };
  passes: number;
  incomplete: number;
};
const pages: PageResult[] = [];
const checks: Array<{ id: string; title: string; status: 'PASS' | 'FAIL'; detail: string }> = [];
const browser = new Browser();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const owner = await createClient('sqe-a11y');

async function analyze(id: string, route: string, title: string, expectText: string) {
  await browser.go(route);
  await browser.until(expectText);
  await sleep(600);
  await browser.js(axeSource);
  const result = await browser.js(`(async () => {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] }, resultTypes: ['violations'] });
    return {
      violations: r.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        help: v.help,
        wcag: v.tags.filter(t => t.startsWith('wcag')),
        nodeCount: v.nodes.length,
        sampleTargets: v.nodes.slice(0, 3).map(n => (n.target || []).join(' ')),
      })),
      passes: r.passes.length,
      incomplete: r.incomplete.length,
    };
  })()`);
  const counts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const v of result.violations as Violation[]) {
    const key = (v.impact ?? 'minor') as keyof typeof counts;
    counts[key] += 1;
  }
  pages.push({ id, route, title, violations: result.violations, counts, passes: result.passes, incomplete: result.incomplete });
  console.log(
    `${id} ${route} violations=${result.violations.length} [critical=${counts.critical} serious=${counts.serious} moderate=${counts.moderate} minor=${counts.minor}] passes=${result.passes}`,
  );
  return result;
}

try {
  await owner.call('/links', 'POST', { destination: 'https://example.com/a11y', title: 'Accessibility seeded link' });
  await browser.start();
  await browser.call('Network.enable');
  await browser.call('Network.clearBrowserCookies');
  await browser.call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  await analyze('A11Y-PUBLIC', '/', 'Public landing', 'ScaleLink');
  await analyze('A11Y-LOGIN', '/login', 'Login page', 'Sign in');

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
  await analyze('A11Y-DASHBOARD', '/app', 'Dashboard', 'Overview');
  await analyze('A11Y-LINKS', '/app/links', 'Links list', 'Accessibility seeded link');
  await analyze('A11Y-ANALYTICS', '/app/analytics', 'Analytics', 'Analytics');
  await analyze('A11Y-SETTINGS', '/app/settings', 'Settings', 'Personal profile');

  // Targeted structural checks outside axe: labels, images, focus indicator, tab order.
  await browser.go('/login');
  await browser.until('Sign in');
  const loginLabels = await browser.js(
    "[...document.querySelectorAll('input')].map(i=>({id:i.id,type:i.type,labelled: !!(i.labels && i.labels.length) || !!i.getAttribute('aria-label')}))",
  );
  checks.push({
    id: 'A11Y-CHK-01',
    title: 'Login inputs expose programmatic labels',
    status: loginLabels.every((i: any) => i.labelled) ? 'PASS' : 'FAIL',
    detail: JSON.stringify(loginLabels),
  });

  await browser.go('/app/links');
  await browser.until('Accessibility seeded link');
  const images = await browser.js(
    "[...document.images].map(i=>({src:(i.getAttribute('src')||'').slice(0,60),alt:i.getAttribute('alt')}))",
  );
  checks.push({
    id: 'A11Y-CHK-02',
    title: 'Decorative/content images provide alt attributes',
    status: images.every((i: any) => i.alt !== null) ? 'PASS' : 'FAIL',
    detail: JSON.stringify(images.slice(0, 10)),
  });

  await browser.go('/login');
  await browser.until('Sign in');
  let focusCheck: any = null;
  for (let i = 0; i < 12; i++) {
    await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await browser.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(100);
    focusCheck = await browser.js(`(()=>{
      const el = document.activeElement;
      if (!el || el.tagName !== 'INPUT') return null;
      const s = getComputedStyle(el);
      return {id:el.id,type:el.type,outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth,boxShadow:s.boxShadow,focusVisible:el.matches(':focus-visible')};
    })()`);
    if (focusCheck) break;
  }
  const hasIndicator =
    focusCheck &&
    ((focusCheck.outlineStyle !== 'none' && parseFloat(focusCheck.outlineWidth) > 0) ||
      (focusCheck.boxShadow && focusCheck.boxShadow !== 'none'));
  checks.push({
    id: 'A11Y-CHK-03',
    title: 'Keyboard-focused input displays a visible focus indicator',
    status: hasIndicator ? 'PASS' : 'FAIL',
    detail: JSON.stringify(focusCheck),
  });

  await browser.go('/login');
  await browser.until('Sign in');
  await browser.js('document.body.focus()');
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await browser.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(200);
  const firstFocus = await browser.js('({tag:document.activeElement?.tagName,text:(document.activeElement?.textContent||"").trim().slice(0,60),href:document.activeElement?.getAttribute?.("href")})');
  checks.push({
    id: 'A11Y-CHK-04',
    title: 'First Tab stop reaches skip-to-content link',
    status: firstFocus.tag === 'A' && firstFocus.href === '#main' ? 'PASS' : 'FAIL',
    detail: JSON.stringify(firstFocus),
  });
} finally {
  await browser.close();
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
  } catch {
    /* best-effort cleanup */
  }
  writeFileSync(
    'test-results/a11y/results.json',
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        tool: 'axe-core 4.14.1 (WCAG 2.0/2.1/2.2 A+AA + best-practice tags) injected through Chrome DevTools Protocol',
        pages,
        checks,
      },
      null,
      2,
    ),
  );
  const totalViolations = pages.reduce((a, p) => a + p.violations.length, 0);
  const criticalOrSerious = pages.reduce((a, p) => a + p.counts.critical + p.counts.serious, 0);
  console.log(JSON.stringify({ pages: pages.length, totalViolations, criticalOrSerious, checksPassed: checks.filter((c) => c.status === 'PASS').length, checksTotal: checks.length }));
  if (criticalOrSerious > 0 || checks.some((c) => c.status === 'FAIL')) process.exitCode = 1;
}
