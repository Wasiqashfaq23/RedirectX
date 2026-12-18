import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createClient, password } from '../helpers';

async function withWorkspace(page: Page, run: (email: string) => Promise<void>) {
  const owner = await createClient(`six-page-regression-${randomUUID().slice(0, 8)}`);
  let cleanupPassword = password;
  try {
    await page.goto('/login');
    await page.getByLabel('Email').fill(owner.email);
    await page.getByLabel('Password', { exact: false }).first().fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await run(owner.email);
  } finally {
    await owner.call('/auth/login', 'POST', { email: owner.email, password: cleanupPassword });
    await owner.call('/account', 'DELETE', {
      password: cleanupPassword,
      confirmation: 'DELETE MY ACCOUNT',
    });
  }
}

test('Analytics shows only the three supported visitor breakdowns', async ({ page }) => {
  await withWorkspace(page, async () => {
    await page.goto('/app/analytics');
    await expect(page.getByRole('heading', { name: 'Where visits come from' })).toBeVisible();
    const breakdowns = page.locator('section[aria-labelledby="breakdowns-title"] section[aria-label]');
    await expect(breakdowns).toHaveCount(3);
    for (const [index, label] of ['Country · IP estimate', 'Devices', 'Browsers'].entries()) {
      await expect(breakdowns.nth(index)).toHaveAttribute('aria-label', label);
    }
    await expect(page.getByText('No recorded traffic.')).toHaveCount(3);
  });
});

test('Create link rejects an invalid destination before submission', async ({ page }) => {
  await withWorkspace(page, async () => {
    await page.goto('/app/links');
    await page.getByRole('button', { name: 'Create link' }).click();
    const dialog = page.getByRole('dialog');
    const title = dialog.getByLabel('Link title');
    const destination = dialog.getByLabel('Destination URL');
    await title.fill('Invalid destination regression');
    await destination.fill('not-a-valid-url');
    await dialog.getByRole('button', { name: 'Shorten link' }).click();
    await expect(dialog.getByRole('heading', { name: 'Create link' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Short link created' })).toHaveCount(0);
    expect(await destination.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
    await expect(page.getByText('Invalid destination regression', { exact: true })).toHaveCount(0);
  });
});
