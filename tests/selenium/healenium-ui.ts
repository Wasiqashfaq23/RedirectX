/* eslint-disable @typescript-eslint/no-explicit-any -- Test assertions use runtime API envelopes. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Builder, By, until, type WebDriver, type WebElement } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { createClient, password as testPassword } from '../helpers';

const SHOTS = 'test-results/selenium/screenshots';
const RESULTS = 'test-results/selenium/healenium-ui-results.json';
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
const baseUrl = process.env.WEB_URL ?? 'http://localhost:5173';
const publicBase = process.env.PUBLIC_URL ?? 'http://localhost:4000';
const proxyUrl = process.env.HEALENIUM_PROXY_URL ?? 'http://127.0.0.1:18085';
const timeout = 20000;

const options = new chrome.Options();
options.setChromeBinaryPath(process.env.CHROME_BIN ?? '/opt/google/chrome/chrome');
options.addArguments(
  '--headless=new',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--window-size=1440,900',
);

const driver: WebDriver = await new Builder()
  .usingServer(proxyUrl)
  .forBrowser('chrome')
  .setChromeOptions(options)
  .build();

const waitCss = async (selector: string, visible = true): Promise<WebElement> => {
  const element = await driver.wait(until.elementLocated(By.css(selector)), timeout);
  if (visible) await driver.wait(until.elementIsVisible(element), timeout);
  return element;
};

const waitXpath = async (xpath: string, visible = true): Promise<WebElement> => {
  const element = await driver.wait(until.elementLocated(By.xpath(xpath)), timeout);
  if (visible) await driver.wait(until.elementIsVisible(element), timeout);
  return element;
};

const bodyText = async (): Promise<string> =>
  driver.executeScript<string>('return document.body ? document.body.innerText : ""');

const waitText = async (pattern: RegExp): Promise<void> => {
  await driver.wait(
    async () => pattern.test(await bodyText()),
    timeout,
    `Expected page text matching ${pattern}`,
  );
};

const waitUrl = async (predicate: (url: URL) => boolean): Promise<void> => {
  await driver.wait(
    async () => predicate(new URL(await driver.getCurrentUrl())),
    timeout,
    'Expected URL change',
  );
};

const shot = async (name: string): Promise<string> => {
  const path = `${SHOTS}/${name}.png`;
  writeFileSync(path, Buffer.from(await driver.takeScreenshot(), 'base64'));
  return path;
};

const fill = async (selector: string, value: string): Promise<void> => {
  const input = await waitCss(selector);
  await input.clear();
  await input.sendKeys(value);
};

const checkpoint = async (
  id: string,
  title: string,
  fn: () => Promise<{ actual: string; evidence: string[] }>,
): Promise<void> => {
  const started = Date.now();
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
};

const owner = await createClient('sqe-selenium');
const email = (owner as any).email as string;
const api = async (path: string, method = 'GET', body?: unknown) => {
  const r = await owner.call(path, method, body);
  assert.ok(r.status < 300, `${method} ${path} -> ${r.status}`);
  return r.result.data;
};

try {
  const campaign = await api('/campaigns', 'POST', { name: 'Selenium Healenium Campaign', status: 'ACTIVE' });
  const summer = await api('/links', 'POST', {
    title: 'SQE Summer Launch',
    destination: 'https://example.com/summer',
    description: 'Selenium Healenium UI evidence link',
    campaignId: campaign.id,
  });
  await api('/links', 'POST', { title: 'SQE Winter Promo', destination: 'https://example.com/winter' });
  const gated = await api('/links', 'POST', {
    title: 'SQE Password Gate',
    destination: 'https://example.com/secret',
    password: 'Gate-Password-123',
  });

  await checkpoint('UI-001', 'Public landing page renders', async () => {
    await driver.get(`${baseUrl}/`);
    await waitCss('h1');
    const text = await bodyText();
    assert.ok(text.length > 200, `Landing text too short: ${text.length}`);
    assert.match(text, /ScaleLink/i);
    return { actual: `Landing rendered (${text.length} chars)`, evidence: [await shot('01-selenium-landing')] };
  });

  await checkpoint('UI-002', 'Login page renders form', async () => {
    await driver.get(`${baseUrl}/login`);
    await waitCss('input[type=email]');
    await waitCss('input[type=password]');
    await waitXpath("//button[contains(normalize-space(.), 'Sign in')]");
    return { actual: 'Login form rendered', evidence: [await shot('02-selenium-login')] };
  });

  await checkpoint('UI-003', 'Invalid login shows error feedback', async () => {
    await fill('input[type=email]', email);
    await fill('input[type=password]', 'Wrong-Password-000');
    const submit = await waitXpath("//button[contains(normalize-space(.), 'Sign in')]");
    await submit.click();
    const alert = await waitCss('[role=alert]');
    const text = (await alert.getText()).trim();
    assert.match(text, /Invalid email or password/i);
    return { actual: `Alert shown: ${text}`, evidence: [await shot('03-selenium-login-error')] };
  });

  await checkpoint('UI-004', 'Valid UI login reaches dashboard', async () => {
    await driver.get(`${baseUrl}/login`);
    await fill('input[type=email]', email);
    await fill('input[type=password]', testPassword);
    const submit = await waitXpath("//button[contains(normalize-space(.), 'Sign in')]");
    await submit.click();
    await waitUrl((url) => url.pathname.startsWith('/app'));
    await waitText(/Overview/);
    return {
      actual: `Navigated to ${new URL(await driver.getCurrentUrl()).pathname}`,
      evidence: [await shot('04-selenium-dashboard')],
    };
  });

  await checkpoint('UI-005', 'Dashboard shows workspace overview without verification banner', async () => {
    await driver.get(`${baseUrl}/app`);
    await waitText(/Overview/);
    const text = await bodyText();
    assert.ok(!text.includes('Verify your email to see your dashboard'));
    assert.match(text, /links/i);
    return { actual: 'Overview dashboard rendered', evidence: [await shot('05-selenium-dashboard-reload')] };
  });

  await checkpoint('UI-006', 'Links page lists seeded links', async () => {
    await driver.get(`${baseUrl}/app/links`);
    await waitText(/SQE Summer Launch/);
    await waitText(/SQE Winter Promo/);
    return { actual: 'Seeded links visible in table', evidence: [await shot('06-selenium-links-list')] };
  });

  await checkpoint('UI-007', 'Create link through UI modal', async () => {
    await driver.get(`${baseUrl}/app/links`);
    await waitText(/SQE Summer Launch/);
    const open = await waitXpath("//button[contains(normalize-space(.), 'Create link')]");
    await open.click();
    await waitCss('#link-destination');
    await fill('#link-destination', 'https://example.com/ui-created');
    await fill('#link-title', 'UI Created Evidence');
    const create = await waitXpath("//button[contains(normalize-space(.), 'Create short link')]");
    await create.click();
    await waitText(/UI Created Evidence/);
    return { actual: 'UI-created link listed', evidence: [await shot('07-selenium-links-after-create')] };
  });

  await checkpoint('UI-008', 'Links search filters the table', async () => {
    const search = await waitCss('input[aria-label="Search links"]');
    await search.click();
    await search.clear();
    for (const char of 'Summer') {
      await search.sendKeys(char);
      await driver.sleep(100);
    }
    await driver.wait(
      async () => {
        const text = await bodyText();
        return text.includes('SQE Summer Launch') && !text.includes('UI Created Evidence');
      },
      timeout,
      'Search did not filter the table',
    );
    return { actual: 'Search narrowed list to Summer matches', evidence: [await shot('08-selenium-links-search')] };
  });

  await checkpoint('UI-009', 'Link detail page shows configuration', async () => {
    await driver.get(`${baseUrl}/app/links/${summer.id}`);
    await waitText(/SQE Summer Launch/);
    await waitText(/https:\/\/example\.com\/summer/);
    return {
      actual: 'Link detail rendered with destination and tabs',
      evidence: [await shot('09-selenium-link-detail')],
    };
  });

  await checkpoint('UI-010', 'Analytics page renders charts', async () => {
    await driver.get(`${baseUrl}/app/analytics`);
    await waitText(/Analytics/);
    await waitText(/Successful clicks/);
    await waitText(/Estimated visitors/);
    await waitText(/Conversions/);
    const metrics = (await driver.findElements(By.css('main strong'))).length;
    assert.ok(metrics >= 4, `Expected >=4 metric values, found ${metrics}`);
    return { actual: `Analytics rendered with ${metrics} metric values`, evidence: [await shot('10-selenium-analytics')] };
  });

  await checkpoint('UI-011', 'Settings page shows personal profile form', async () => {
    await driver.get(`${baseUrl}/app/settings`);
    await waitText(/Personal profile/);
    await waitXpath("//button[normalize-space(.)='Save']");
    return { actual: 'Personal profile settings rendered', evidence: [await shot('11-selenium-settings')] };
  });

  await checkpoint('UI-012', 'Team page lists workspace owner', async () => {
    await driver.get(`${baseUrl}/app/team`);
    await waitText(/Team/);
    await waitText(/Owner/);
    const text = await bodyText();
    assert.ok(text.includes('sqe-selenium'));
    assert.match(text, /OWNER/i);
    return {
      actual: 'Team page lists owner membership with OWNER role',
      evidence: [await shot('12-selenium-team')],
    };
  });

  await checkpoint('UI-013', 'Developers page renders API integration tools', async () => {
    await driver.get(`${baseUrl}/app/developers`);
    await waitText(/Developers/);
    assert.match(await bodyText(), /API/i);
    return { actual: 'Developers page rendered', evidence: [await shot('13-selenium-developers')] };
  });

  await checkpoint('UI-014', 'QR codes page renders generator', async () => {
    await driver.get(`${baseUrl}/app/qr-codes`);
    await waitText(/QR/);
    return { actual: 'QR codes page rendered', evidence: [await shot('14-selenium-qr-codes')] };
  });

  await checkpoint('UI-015', 'Password-protected link shows unlock gate', async () => {
    await driver.get(`${publicBase}/${gated.code}`);
    await waitCss('input[type=password]');
    assert.match(await bodyText(), /password/i);
    return {
      actual: `Password gate rendered at /${gated.code}`,
      evidence: [await shot('15-selenium-unlock-gate')],
    };
  });

  await checkpoint('UI-016', 'Unknown short link returns friendly error page', async () => {
    await driver.get(`${publicBase}/this-code-does-not-exist-xyz`);
    await waitText(/not found|unavailable|expired|invalid/i);
    return { actual: 'Short-link error page rendered without redirect', evidence: [await shot('16-selenium-public-404')] };
  });

  await checkpoint('UI-017', 'SPA unknown route shows 404 page', async () => {
    await driver.get(`${baseUrl}/this-page-does-not-exist`);
    await waitText(/not found/i);
    return { actual: 'In-app Not Found page rendered', evidence: [await shot('17-selenium-app-404')] };
  });

  await checkpoint('UI-018', 'Mobile links view fits 375px viewport', async () => {
    await driver.manage().window().setRect({ width: 375, height: 812, x: 0, y: 0 });
    await driver.get(`${baseUrl}/app/links`);
    await waitText(/SQE Summer Launch/);
    const metrics = await driver.executeScript<{ sw: number; iw: number }>(
      'return { sw: document.documentElement.scrollWidth, iw: window.innerWidth }',
    );
    assert.ok(metrics.sw <= metrics.iw + 1, `Horizontal overflow: ${metrics.sw} > ${metrics.iw}`);
    return {
      actual: `No horizontal overflow (${metrics.sw} <= ${metrics.iw})`,
      evidence: [await shot('18-selenium-mobile-links')],
    };
  });

  await checkpoint('UI-019', 'Mobile dashboard fits 375px viewport', async () => {
    await driver.get(`${baseUrl}/app`);
    await waitText(/Overview/);
    const metrics = await driver.executeScript<{ sw: number; iw: number }>(
      'return { sw: document.documentElement.scrollWidth, iw: window.innerWidth }',
    );
    assert.ok(metrics.sw <= metrics.iw + 1, `Horizontal overflow: ${metrics.sw} > ${metrics.iw}`);
    return {
      actual: `No horizontal overflow (${metrics.sw} <= ${metrics.iw})`,
      evidence: [await shot('19-selenium-mobile-dashboard')],
    };
  });
  await driver.manage().window().setRect({ width: 1440, height: 900, x: 0, y: 0 });

  await checkpoint('UI-020', 'Platform admin page renders for admin session', async () => {
    const login = await fetch(`${publicBase}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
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
    await driver.manage().deleteAllCookies();
    for (const cookie of cookies) {
      await driver.manage().addCookie({ ...cookie, domain: 'localhost', path: '/' });
    }
    await driver.get(`${baseUrl}/app/admin`);
    await waitText(/Platform administration/);
    return { actual: 'Platform administration rendered for admin', evidence: [await shot('20-selenium-admin')] };
  });

  await checkpoint('UI-021', 'Skip-to-content link is present on app shell', async () => {
    const skipLinks = await driver.findElements(By.css('a[href="#main"]'));
    assert.equal(skipLinks.length, 1, `Expected one skip link, found ${skipLinks.length}`);
    const text = (await skipLinks[0].getText()).trim();
    assert.match(text, /skip to main content/i);
    return { actual: `Skip link found: "${text}"`, evidence: [] };
  });
} finally {
  writeFileSync(
    RESULTS,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        tool: 'Selenium WebDriver via Healenium proxy',
        proxyUrl,
        checks,
      },
      null,
      2,
    ),
  );
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password: testPassword });
  } catch {
    /* best-effort cleanup */
  }
  await driver.quit();
}

const failed = checks.filter((check) => check.status === 'FAIL');
if (failed.length > 0) {
  console.error(`${failed.length} Selenium checkpoint(s) failed`);
  process.exitCode = 1;
} else {
  console.log(`All ${checks.length} Selenium checkpoints passed through ${proxyUrl}`);
}
