import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { createClient, password } from '../helpers';

async function signIn(page: Page, email: string, secret: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: false }).first().fill(secret);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
}

test('the six-page workspace supports its basic workflows in Chrome', async ({ page, context }) => {
  const owner = await createClient('simple-browser');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const names = ['Overview', 'Links', 'QR Codes', 'Campaigns', 'Analytics', 'Settings'];
  const updatedPassword = `Test-${randomUUID()}`;
  let cleanupPassword = password;
  const screenshots = 'test-results/playwright/simple';
  mkdirSync(screenshots, { recursive: true });

  try {
    await test.step('Overview exposes only six destinations', async () => {
      await signIn(page, owner.email, password);
      await expect(nav.getByRole('link')).toHaveText(names);
      await expect(page.getByText('Total links')).toBeVisible();
      await page.screenshot({ path: `${screenshots}/overview.png` });
    });

    await test.step('Create a link from a title and destination and verify the redirect', async () => {
      await page.getByRole('link', { name: 'Create link' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.locator('input')).toHaveCount(2);
      await dialog.getByLabel('Link title').fill('Student guide');
      await dialog.getByLabel('Destination URL').fill('https://example.com/guide');
      await dialog.getByRole('button', { name: 'Shorten link' }).click();
      await expect(dialog.getByRole('heading', { name: 'Short link created' })).toBeVisible();
      const anchor = dialog.getByRole('link');
      await expect(anchor).toBeVisible();
      const response = await context.request.get((await anchor.getAttribute('href'))!, { maxRedirects: 0 });
      expect(response.status()).toBe(302);
      expect(response.headers().location).toBe('https://example.com/guide');
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(page.getByText('Student guide')).toBeVisible();
      await page.screenshot({ path: `${screenshots}/links.png` });
    });

    await test.step('Generate and download a QR code for the link', async () => {
      await nav.getByRole('link', { name: 'QR Codes', exact: true }).click();
      await page.getByRole('button', { name: 'Create QR code' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByLabel('Link', { exact: false }).last()).toBeVisible();
      await dialog.getByRole('button', { name: 'Generate QR code' }).click();
      await expect(page.getByRole('img', { name: 'QR code for Student guide' })).toBeVisible();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download PNG' }).click();
      expect((await download).suggestedFilename()).toMatch(/^qr-.*\.png$/);
      await page.screenshot({ path: `${screenshots}/qr-codes.png` });
    });

    await test.step('Create a campaign by name and add the link', async () => {
      await nav.getByRole('link', { name: 'Campaigns', exact: true }).click();
      await expect(page.getByText('UTM Builder')).toHaveCount(0);
      await page.getByRole('button', { name: 'Create campaign' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.locator('input')).toHaveCount(1);
      await dialog.getByLabel('Campaign name').fill('Class project');
      await dialog.getByRole('button', { name: 'Save campaign' }).click();
      await expect(page.getByText('Class project')).toBeVisible();
      await page.getByRole('button', { name: 'Add link' }).click();
      await dialog.getByRole('button', { name: 'Add to campaign' }).click();
      await expect(page.getByText('1 link in this campaign', { exact: true })).toBeVisible();
      await page.screenshot({ path: `${screenshots}/campaigns.png` });
    });

    await test.step('Analytics offers one date range', async () => {
      await page.getByRole('link', { name: 'View analytics' }).click();
      await expect(page.getByText('Showing campaign traffic.')).toBeVisible();
      await page.getByRole('link', { name: 'Show all links' }).click();
      await page.getByLabel('Date range').selectOption('7');
      await expect(page.getByRole('heading', { name: 'Traffic over time' })).toBeVisible();
      await expect(page.getByText('Estimated visitors')).toBeVisible();
      await page.screenshot({ path: `${screenshots}/analytics.png`, fullPage: true });
    });

    await test.step('Profile and appearance changes survive reload', async () => {
      await nav.getByRole('link', { name: 'Settings', exact: true }).click();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
        'Profile',
        'Reset password',
        'Appearance',
      ]);
      await page.getByLabel('Display name').fill('Student Operator');
      await page.getByRole('button', { name: 'Save profile' }).click();
      await expect(page.getByRole('button', { name: 'Account menu for Student Operator' })).toBeVisible();
      await page.getByLabel('Theme').selectOption('dark');
      await page.getByRole('button', { name: 'Save appearance' }).click();
      await expect(page.locator('html')).toHaveClass(/dark/);
      await page.reload();
      await expect(page.getByLabel('Display name')).toHaveValue('Student Operator');
      await expect(page.getByLabel('Theme')).toHaveValue('dark');
      await expect(page.locator('html')).toHaveClass(/dark/);
      await page.getByLabel('Theme').selectOption('light');
      await page.getByRole('button', { name: 'Save appearance' }).click();
      await expect(page.locator('html')).not.toHaveClass(/dark/);
      await expect(page.getByLabel('Display name')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${screenshots}/settings.png` });
    });

    await test.step('Reset password and sign in again', async () => {
      await page.getByLabel('Current password').fill(password);
      await page.getByLabel('New password').fill(updatedPassword);
      const responsePromise = page.waitForResponse((response) =>
        response.url().endsWith('/account/password'),
      );
      await page.getByRole('button', { name: 'Change password' }).click();
      const response = await responsePromise;
      expect(response.status()).toBe(200);
      cleanupPassword = updatedPassword;
      await expect(page.getByLabel('New password')).toHaveValue('');
      await page.getByRole('button', { name: 'Account menu for Student Operator' }).click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
      await signIn(page, owner.email, updatedPassword);
    });

    await test.step('Settings fits a narrow Chrome viewport', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await nav.getByRole('link', { name: 'Settings' }).click();
      await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(376);
      await page.screenshot({ path: `${screenshots}/mobile-settings.png`, fullPage: true });
    });
  } finally {
    await owner.call('/auth/login', 'POST', { email: owner.email, password: cleanupPassword });
    await owner.call('/account', 'DELETE', { password: cleanupPassword, confirmation: 'DELETE MY ACCOUNT' });
  }
});
