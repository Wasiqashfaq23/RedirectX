/* eslint-disable @typescript-eslint/no-explicit-any -- Test assertions use runtime API envelopes. */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient, password as testPassword } from '../helpers';

const SHOTS = 'test-results/playwright/screenshots';
mkdirSync(SHOTS, { recursive: true });

type Check = {
  id: string;
  title: string;
  status: 'PASS' | 'FAIL';
  durationMs: number;
  actual: string;
  evidence: string[];
};

const checks: Check[] = [];

test('Playwright browser UI walkthrough (21 checkpoints)', async ({ page }) => {
  const owner = await createClient('sqe-manual');
  const email = (owner as any).email as string;
  const api = async (path: string, method = 'GET', body?: unknown) => {
    const r = await owner.call(path, method, body);
    expect(r.status, `${method} ${path} -> ${r.status}`).toBeLessThan(300);
    return r.result.data;
  };

  const shot = async (name: string) => {
    const path = `${SHOTS}/${name}.png`;
    await page.screenshot({ path });
    return path;
  };

  const checkpoint = async (id: string, title: string, fn: () => Promise<{ actual: string; evidence: string[] }>) => {
    const started = Date.now();
    await test.step(`${id} ${title}`, async () => {
      try {
        const { actual, evidence } = await fn();
        checks.push({ id, title, status: 'PASS', durationMs: Date.now() - started, actual, evidence });
        console.log(`PASS ${id} ${title}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        checks.push({ id, title, status: 'FAIL', durationMs: Date.now() - started, actual: message, evidence: [] });
        console.log(`FAIL ${id} ${title} :: ${message}`);
        throw error;
      }
    });
  };

  try {
    const campaign = await api('/campaigns', 'POST', { name: 'Playwright Manual Campaign', status: 'ACTIVE' });
    const summer = await api('/links', 'POST', {
      title: 'SQE Summer Launch',
      destination: 'https://example.com/summer',
      description: 'Playwright UI evidence link',
      campaignId: campaign.id,
    });
    await api('/links', 'POST', { title: 'SQE Winter Promo', destination: 'https://example.com/winter' });
    const gated = await api('/links', 'POST', {
      title: 'SQE Password Gate',
      destination: 'https://example.com/secret',
      password: 'Gate-Password-123',
    });

    await checkpoint('UI-001', 'Public landing page renders', async () => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      const text = await page.locator('body').innerText();
      expect(text.length).toBeGreaterThan(200);
      expect(text).toMatch(/RedirectX/i);
      return { actual: `Landing rendered (${text.length} chars)`, evidence: [await shot('01-public-landing')] };
    });

    await checkpoint('UI-002', 'Login page renders form', async () => {
      await page.goto('/login');
      await expect(page.locator('input[type=email]')).toBeVisible();
      await expect(page.locator('input[type=password]')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
      return { actual: 'Login form rendered', evidence: [await shot('02-login-page')] };
    });

    await checkpoint('UI-003', 'Invalid login shows error feedback', async () => {
      await page.locator('input[type=email]').fill(email);
      await page.locator('input[type=password]').fill('Wrong-Password-000');
      await page.getByRole('button', { name: 'Sign in' }).click();
      const alert = page.locator('[role=alert]');
      await expect(alert).toContainText('Invalid email or password');
      return { actual: `Alert shown: ${(await alert.innerText()).trim()}`, evidence: [await shot('03-login-error')] };
    });

    await checkpoint('UI-004', 'Valid UI login reaches dashboard', async () => {
      await page.goto('/login');
      await page.locator('input[type=email]').fill(email);
      await page.locator('input[type=password]').fill(testPassword);
      await page.getByRole('button', { name: 'Sign in' }).click();
      await page.waitForURL((url) => url.pathname.startsWith('/app'));
      await expect(page.getByText('Overview').first()).toBeVisible();
      return { actual: `Navigated to ${new URL(page.url()).pathname}`, evidence: [await shot('04-dashboard')] };
    });

    await checkpoint('UI-005', 'Dashboard shows workspace overview without verification banner', async () => {
      await page.goto('/app');
      await expect(page.getByText('Overview').first()).toBeVisible();
      const text = await page.locator('body').innerText();
      expect(text).not.toContain('Verify your email to see your dashboard');
      expect(text).toMatch(/links/i);
      return { actual: 'Overview dashboard rendered', evidence: [await shot('05-dashboard-reload')] };
    });

    await checkpoint('UI-006', 'Links page lists seeded links', async () => {
      await page.goto('/app/links');
      await expect(page.getByText('SQE Summer Launch').first()).toBeVisible();
      await expect(page.getByText('SQE Winter Promo').first()).toBeVisible();
      return { actual: 'Seeded links visible in table', evidence: [await shot('06-links-list')] };
    });

    await checkpoint('UI-007', 'Create link through UI modal', async () => {
      await page.goto('/app/links');
      await expect(page.getByText('SQE Summer Launch').first()).toBeVisible();
      await page.getByRole('button', { name: 'Create link' }).click();
      await expect(page.getByText('Create short link').first()).toBeVisible();
      await page.locator('#link-destination').fill('https://example.com/ui-created');
      await page.locator('#link-title').fill('UI Created Evidence');
      await page.getByRole('button', { name: 'Create short link' }).click();
      await expect(page.getByText('UI Created Evidence').first()).toBeVisible();
      return { actual: 'UI-created link listed', evidence: [await shot('07-links-after-create')] };
    });

    await checkpoint('UI-008', 'Links search filters the table', async () => {
      const search = page.locator('input[aria-label="Search links"]');
      await search.fill('Summer');
      await expect(page.getByText('UI Created Evidence')).toHaveCount(0);
      await expect(page.getByText('SQE Summer Launch').first()).toBeVisible();
      const evidence = await shot('08-links-search');
      await search.fill('');
      return { actual: 'Search narrowed list to Summer matches', evidence: [evidence] };
    });

    await checkpoint('UI-009', 'Link detail page shows configuration', async () => {
      await page.goto(`/app/links/${summer.id}`);
      await expect(page.getByText('SQE Summer Launch').first()).toBeVisible();
      await expect(page.getByText('https://example.com/summer').first()).toBeVisible();
      return { actual: 'Link detail rendered with destination and tabs', evidence: [await shot('09-link-detail')] };
    });

    await checkpoint('UI-010', 'Analytics page renders metrics and traffic state', async () => {
      await page.goto('/app/analytics');
      await expect(page.getByText('Analytics').first()).toBeVisible();
      await expect(page.getByText('Successful clicks').first()).toBeVisible();
      await expect(page.getByText('Estimated visitors').first()).toBeVisible();
      await expect(page.getByText('Conversions').first()).toBeVisible();
      const metrics = page.locator('main .traffic-stats dd');
      await expect(metrics).toHaveCount(4);
      await expect(page.getByText('No clicks in this period')).toBeVisible();
      return { actual: `Analytics rendered with ${await metrics.count()} metric values`, evidence: [await shot('10-analytics')] };
    });

    await checkpoint('UI-011', 'Settings page shows personal profile form', async () => {
      await page.goto('/app/settings');
      await expect(page.getByText('Personal profile').first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save', exact: true }).first()).toBeVisible();
      return { actual: 'Personal profile settings rendered', evidence: [await shot('11-settings')] };
    });

    await checkpoint('UI-012', 'Team page lists workspace owner', async () => {
      await page.goto('/app/team');
      await expect(page.getByText('Team').first()).toBeVisible();
      await expect(page.getByText('Owner').first()).toBeVisible();
      const text = await page.locator('body').innerText();
      expect(text).toContain('sqe-manual');
      expect(text).toMatch(/OWNER/i);
      return { actual: 'Team page lists owner membership with OWNER role', evidence: [await shot('12-team')] };
    });

    await checkpoint('UI-013', 'Developers page renders API integration tools', async () => {
      await page.goto('/app/developers');
      await expect(page.getByText('Developers').first()).toBeVisible();
      expect(await page.locator('body').innerText()).toMatch(/API/i);
      return { actual: 'Developers page rendered', evidence: [await shot('13-developers')] };
    });

    await checkpoint('UI-014', 'QR codes page renders generator', async () => {
      await page.goto('/app/qr-codes');
      await expect(page.getByText(/QR/).first()).toBeVisible();
      return { actual: 'QR codes page rendered', evidence: [await shot('14-qr-codes')] };
    });

    await checkpoint('UI-015', 'Password-protected link shows unlock gate', async () => {
      await page.goto(`http://localhost:4000/${gated.code}`);
      await expect(page.locator('input[type=password]')).toBeVisible();
      expect(await page.locator('body').innerText()).toMatch(/password/i);
      return { actual: `Password gate rendered at /${gated.code}`, evidence: [await shot('15-unlock-gate')] };
    });

    await checkpoint('UI-016', 'Unknown short link returns friendly error page', async () => {
      await page.goto('http://localhost:4000/this-code-does-not-exist-xyz');
      await expect(page.locator('body')).toContainText(/not found|unavailable|expired|invalid/i);
      return { actual: 'Short-link error page rendered without redirect', evidence: [await shot('16-public-404')] };
    });

    await checkpoint('UI-017', 'SPA unknown route shows 404 page', async () => {
      await page.goto('/this-page-does-not-exist');
      await expect(page.locator('body')).toContainText(/not found/i);
      return { actual: 'In-app Not Found page rendered', evidence: [await shot('17-app-404')] };
    });

    await checkpoint('UI-018', 'Mobile links view fits 375px viewport', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/app/links');
      await expect(page.getByText('SQE Summer Launch').first()).toBeVisible();
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(m.sw).toBeLessThanOrEqual(m.iw + 1);
      return { actual: `No horizontal overflow (${m.sw} <= ${m.iw})`, evidence: [await shot('18-mobile-links')] };
    });

    await checkpoint('UI-019', 'Mobile dashboard fits 375px viewport', async () => {
      await page.goto('/app');
      await expect(page.locator('main').getByRole('heading', { name: 'Overview' }).first()).toBeVisible();
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(m.sw).toBeLessThanOrEqual(m.iw + 1);
      return { actual: `No horizontal overflow (${m.sw} <= ${m.iw})`, evidence: [await shot('19-mobile-dashboard')] };
    });
    await page.setViewportSize({ width: 1440, height: 900 });

    await checkpoint('UI-020', 'Platform admin page renders for admin session', async () => {
      const login = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
        body: JSON.stringify({
          email: process.env.ADMIN_EMAIL ?? 'admin@example.test',
          password: process.env.ADMIN_PASSWORD ?? '',
        }),
      });
      expect(login.status, `admin login ${login.status}`).toBe(200);
      const cookies = login.headers.getSetCookie().map((raw) => {
        const [pair] = raw.split(';');
        const idx = pair.indexOf('=');
        return { name: pair.slice(0, idx), value: pair.slice(idx + 1) };
      });
      await page.context().clearCookies();
      await page.context().addCookies(
        cookies.map((c) => ({
          ...c,
          domain: 'localhost',
          path: '/',
          httpOnly: c.name === 'sl_session',
          sameSite: 'Lax' as const,
        })),
      );
      await page.goto('/app/admin');
      await expect(page.getByText('Platform administration').first()).toBeVisible();
      return { actual: 'Platform administration rendered for admin', evidence: [await shot('20-admin')] };
    });

    await checkpoint('UI-021', 'Skip-to-content link is present on app shell', async () => {
      const skip = page.locator('a[href="#main"]');
      await expect(skip).toHaveCount(1);
      await expect(skip).toContainText(/skip to main content/i);
      return { actual: `Skip link found: "${(await skip.innerText()).trim()}"`, evidence: [] };
    });
  } finally {
    writeFileSync(
      'test-results/playwright/ui-results.json',
      JSON.stringify({ generatedAt: new Date().toISOString(), checks }, null, 2),
    );
    try {
      await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
    } catch {
      /* best-effort cleanup */
    }
  }
});
