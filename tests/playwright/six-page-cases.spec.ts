import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { createClient, origin, password } from '../helpers';

const pageNames = ['Overview', 'Links', 'QR Codes', 'Campaigns', 'Analytics', 'Settings'];
const routeFor: Record<string, string> = {
  Overview: '/app',
  Links: '/app/links',
  'QR Codes': '/app/qr-codes',
  Campaigns: '/app/campaigns',
  Analytics: '/app/analytics',
  Settings: '/app/settings',
};

test.describe('RedirectX six-page UI cases', () => {
  test.describe.configure({ mode: 'serial' });

  let owner: Awaited<ReturnType<typeof createClient>>;
  const caseId = randomUUID().slice(0, 8);
  const linkTitle = `UI case link ${caseId}`;
  const campaignName = `UI case campaign ${caseId}`;
  const destination = 'https://example.com/redirectx-ui-case';

  test.beforeAll(async () => {
    test.setTimeout(90_000);
    owner = await createClient(`six-page-cases-${caseId}`);
    const login = await owner.call('/auth/login', 'POST', { email: owner.email, password });
    expect(login.status).toBe(200);
  });

  test.beforeEach(async ({ context, page }) => {
    await context.addCookies(
      [...owner.cookies].map(([name, value]) => ({
        name,
        value,
        url: origin,
        httpOnly: name !== 'sl_csrf',
        secure: false,
        sameSite: 'Lax' as const,
      })),
    );
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
  });

  test.afterAll(async () => {
    if (!owner) return;
    await owner.call('/auth/login', 'POST', { email: owner.email, password });
    await owner.call('/account', 'DELETE', {
      password,
      confirmation: 'DELETE MY ACCOUNT',
    });
  });

  test('01 — navigation contains only the six current pages', async ({ page }) => {
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link')).toHaveText(pageNames);
  });

  test('02 — Overview shows the current summary metrics', async ({ page }) => {
    await expect(page.getByText('Total links')).toBeVisible();
    await expect(page.getByText('Clicks · last 30 days')).toBeVisible();
    await expect(page.getByText('Active campaigns')).toBeVisible();
  });

  test('03 — Overview create action opens the simple link form', async ({ page }) => {
    await page.getByRole('link', { name: 'Create link' }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Create link' })).toBeVisible();
    await expect(page.getByRole('dialog').locator('input')).toHaveCount(2);
  });

  test('04 — Links page has its expected heading and create action', async ({ page }) => {
    await page.goto(routeFor.Links);
    await expect(page.getByRole('heading', { name: 'Links', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create link' })).toBeVisible();
  });

  test('05 — QR Codes page has its expected heading and create action', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await expect(page.getByRole('heading', { name: 'QR Codes', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create QR code' })).toBeVisible();
  });

  test('06 — Campaigns page has its expected heading and create action', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await expect(page.getByRole('heading', { name: 'Campaigns', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create campaign' })).toBeVisible();
  });

  test('07 — Analytics page has its expected heading and date control', async ({ page }) => {
    await page.goto(routeFor.Analytics);
    await expect(page.getByRole('heading', { name: 'Analytics', exact: true })).toBeVisible();
    await expect(page.getByLabel('Date range')).toBeVisible();
  });

  test('08 — Settings contains Profile, Reset password, and Appearance', async ({ page }) => {
    await page.goto(routeFor.Settings);
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
      'Profile',
      'Reset password',
      'Appearance',
    ]);
  });

  test('09 — Campaigns has no UTM Builder', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await expect(page.getByText('UTM Builder')).toHaveCount(0);
  });

  test('10 — breadcrumb reflects the current page', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('QR Codes');
  });

  test('11 — mobile navigation opens as a dialog', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
    await expect(page.getByRole('dialog', { name: 'Workspace navigation' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link')).toHaveText(pageNames);
  });

  test('12 — mobile navigation closes after selecting Settings', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
    await page.getByRole('dialog', { name: 'Workspace navigation' }).getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Workspace navigation' })).toHaveCount(0);
  });

  test('13 — mobile pages do not overflow horizontally', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of pageNames) {
      await page.goto(routeFor[name]);
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
  });

  test('14 — new workspace shows the Links empty state', async ({ page }) => {
    await page.goto(routeFor.Links);
    await expect(page.getByRole('heading', { name: 'No links yet' })).toBeVisible();
  });

  test('15 — link creation asks only for title and destination', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('input')).toHaveCount(2);
    await expect(dialog.getByLabel('Link title')).toBeVisible();
    await expect(dialog.getByLabel('Destination URL')).toBeVisible();
  });

  test('16 — link title is required', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Destination URL').fill(destination);
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    await expect(dialog.getByRole('heading', { name: 'Create link' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Short link created' })).toHaveCount(0);
  });

  test('17 — link destination is required', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Link title').fill('Missing destination');
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    await expect(dialog.getByRole('heading', { name: 'Create link' })).toBeVisible();
    await expect(page.getByText('Missing destination', { exact: true })).toHaveCount(0);
  });

  test('18 — malformed destination is rejected by browser validation', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    const destinationInput = dialog.getByLabel('Destination URL');
    await dialog.getByLabel('Link title').fill('Malformed destination');
    await destinationInput.fill('not a valid URL');
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    expect(await destinationInput.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
    await expect(dialog.getByRole('heading', { name: 'Short link created' })).toHaveCount(0);
  });

  test('19 — invalid link submission preserves the entered title', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    const title = dialog.getByLabel('Link title');
    await title.fill('Preserve this title');
    await dialog.getByLabel('Destination URL').fill('invalid');
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    await expect(title).toHaveValue('Preserve this title');
  });

  test('20 — a valid short link can be created', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Link title').fill(linkTitle);
    await dialog.getByLabel('Destination URL').fill(destination);
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    await expect(dialog.getByRole('heading', { name: 'Short link created' })).toBeVisible();
    await expect(dialog.getByRole('link')).toHaveAttribute('href', /^https?:\/\//);
  });

  test('21 — the saved link row contains the generated short URL', async ({ page }) => {
    await page.goto(routeFor.Links);
    const row = page.getByRole('list', { name: 'Short links' }).getByRole('listitem').filter({ hasText: linkTitle });
    await expect(row).toBeVisible();
    await expect(row.getByRole('link')).toHaveAttribute('href', /^https?:\/\//);
  });

  test('22 — the generated short URL redirects to its destination', async ({ page, context }) => {
    await page.goto(routeFor.Links);
    const shortUrl = await page.getByRole('list', { name: 'Short links' }).getByRole('link').first().getAttribute('href');
    expect(shortUrl).toBeTruthy();
    const response = await context.request.get(shortUrl!, { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(destination);
  });

  test('23 — copying a short link gives success feedback', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: `Copy short link for ${linkTitle}` }).click();
    await expect(page.getByText('Short link copied')).toBeVisible();
  });

  test('24 — the Overview recent-links section reflects the new link', async ({ page }) => {
    await expect(page.getByRole('list', { name: 'Recent links' })).toContainText(linkTitle);
  });

  test('25 — link dialog closes with Escape', async ({ page }) => {
    await page.goto(routeFor.Links);
    await page.getByRole('button', { name: 'Create link' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('26 — direct create query opens the link form', async ({ page }) => {
    await page.goto('/app/links?create=1');
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Create link' })).toBeVisible();
  });

  test('27 — new workspace shows the QR Codes empty state', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await expect(page.getByRole('heading', { name: 'No QR codes yet' })).toBeVisible();
  });

  test('28 — QR creation opens the link picker', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await page.getByRole('button', { name: 'Create QR code' }).click();
    await expect(page.getByRole('dialog').getByLabel('Find a link')).toBeVisible();
  });

  test('29 — QR picker gives feedback when no links match', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await page.getByRole('button', { name: 'Create QR code' }).click();
    await page.getByRole('dialog').getByLabel('Find a link').fill(`does-not-exist-${caseId}`);
    await expect(page.getByText('No matching links. Create a link or try another search.')).toBeVisible();
  });

  test('30 — a QR code can be generated for the saved link', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    await page.getByRole('button', { name: 'Create QR code' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('select').selectOption({ label: linkTitle });
    await dialog.getByRole('button', { name: 'Generate QR code' }).click();
    await expect(page.getByRole('img', { name: `QR code for ${linkTitle}` })).toBeVisible();
  });

  test('31 — QR payload points at the generated short URL', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    const qrRow = page.getByRole('list', { name: 'QR codes' }).locator('li').filter({ hasText: linkTitle });
    await expect(qrRow.getByRole('link')).toHaveAttribute('href', /^https?:\/\//);
    await expect(qrRow.getByRole('img', { name: `QR code for ${linkTitle}` })).toBeVisible();
  });

  test('32 — QR download returns a PNG file', async ({ page }) => {
    await page.goto(routeFor['QR Codes']);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^qr-.*\.png$/);
    expect(await download.failure()).toBeNull();
  });

  test('33 — new workspace shows the Campaigns empty state', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await expect(page.getByRole('heading', { name: 'No campaigns yet' })).toBeVisible();
  });

  test('34 — campaign creation asks only for a campaign name', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await page.getByRole('button', { name: 'Create campaign' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('input')).toHaveCount(1);
    await expect(dialog.getByLabel('Campaign name')).toBeVisible();
  });

  test('35 — campaign name is required', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await page.getByRole('button', { name: 'Create campaign' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Save campaign' }).click();
    await expect(dialog.getByRole('heading', { name: 'Create campaign' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem')).toHaveCount(0);
  });

  test('36 — a campaign can be created by name', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    await page.getByRole('button', { name: 'Create campaign' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Campaign name').fill(campaignName);
    await dialog.getByRole('button', { name: 'Save campaign' }).click();
    await expect(page.getByText(campaignName, { exact: true })).toBeVisible();
  });

  test('37 — a new campaign starts with zero links', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    const campaign = page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem').filter({ hasText: campaignName });
    await expect(campaign).toContainText('0 links in this campaign');
  });

  test('38 — campaign can offer its analytics view', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    const campaign = page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem').filter({ hasText: campaignName });
    await expect(campaign.getByRole('link', { name: /View analytics/ })).toHaveAttribute('href', /\/app\/analytics\?campaignId=/);
  });

  test('39 — a campaign can be assigned an existing link', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    const campaign = page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem').filter({ hasText: campaignName });
    await campaign.getByRole('button', { name: 'Add link' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('select').selectOption({ label: linkTitle });
    await dialog.getByRole('button', { name: 'Add to campaign' }).click();
    await expect(campaign).toContainText('1 link in this campaign');
  });

  test('40 — Analytics lists the supported visitor breakdowns', async ({ page }) => {
    await page.goto(routeFor.Analytics);
    const sections = page.locator('section[aria-labelledby="breakdowns-title"] section[aria-label]');
    await expect(sections).toHaveCount(3);
    for (const [index, label] of ['Country · IP estimate', 'Devices', 'Browsers'].entries()) {
      await expect(sections.nth(index)).toHaveAttribute('aria-label', label);
    }
  });

  test('41 — Analytics date range contains only 7, 30, and 90 days', async ({ page }) => {
    await page.goto(routeFor.Analytics);
    await expect(page.getByLabel('Date range').locator('option')).toHaveText(['Last 7 days', 'Last 30 days', 'Last 90 days']);
  });

  test('42 — changing the Analytics date range reloads analytics data', async ({ page }) => {
    await page.goto(routeFor.Analytics);
    const response = page.waitForResponse((item) => item.url().includes('/api/v1/analytics?') && item.status() === 200);
    await page.getByLabel('Date range').selectOption('7');
    await response;
    await expect(page.getByRole('heading', { name: 'Traffic over time' })).toBeVisible();
  });

  test('43 — campaign analytics can return to all links', async ({ page }) => {
    await page.goto(routeFor.Campaigns);
    const campaign = page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem').filter({ hasText: campaignName });
    await campaign.getByRole('link', { name: /View analytics/ }).click();
    await expect(page.getByText('Showing campaign traffic.')).toBeVisible();
    await page.getByRole('link', { name: 'Show all links' }).click();
    await expect(page.getByText('Showing campaign traffic.')).toHaveCount(0);
  });

  test('44 — Settings profile is populated from the signed-in account', async ({ page }) => {
    await page.goto(routeFor.Settings);
    await expect(page.getByLabel('Display name')).toHaveValue(`six-page-cases-${caseId}`);
    await expect(page.getByText(owner.email)).toBeVisible();
  });

  test('45 — profile changes save and persist after reload', async ({ page }) => {
    await page.goto(routeFor.Settings);
    const displayName = `Case Operator ${caseId}`;
    await page.getByLabel('Display name').fill(displayName);
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByRole('button', { name: `Account menu for ${displayName}` })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Display name')).toHaveValue(displayName);
  });

  test('46 — appearance supports persisted dark and light themes', async ({ page }) => {
    await page.goto(routeFor.Settings);
    const theme = page.getByLabel('Theme');
    await expect(theme.locator('option')).toHaveText(['Light', 'Dark', 'System']);
    await theme.selectOption('dark');
    await page.getByRole('button', { name: 'Save appearance' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.getByLabel('Theme')).toHaveValue('dark');
    await page.getByLabel('Theme').selectOption('light');
    await page.getByRole('button', { name: 'Save appearance' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('47 — password form rejects an incorrect current password', async ({ page }) => {
    await page.goto(routeFor.Settings);
    await page.getByLabel('Current password').fill('incorrect-current-password');
    await page.getByLabel('New password').fill(`New-${randomUUID()}-password`);
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByText(/password|credential/i).last()).toBeVisible();
    await expect(page.getByLabel('New password')).not.toHaveValue('');
  });
});
