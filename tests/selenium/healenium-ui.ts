import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Builder, By, until, type WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { createClient, origin, password } from '../helpers';

const proxy = process.env.HEALENIUM_PROXY_URL ?? 'http://127.0.0.1:18085/wd/hub';
const options = new chrome.Options();
options.setChromeBinaryPath(process.env.CHROME_BIN ?? '/opt/google/chrome/google-chrome');
options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900');
const account = await createClient('simple-healing');
let browser: WebDriver | undefined;
try {
  const driver = await new Builder()
    .usingServer(proxy)
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();
  browser = driver;
  const wait = (selector: string) => driver.wait(until.elementLocated(By.css(selector)), 15000);
  await driver.get(`${origin}/login`);
  for (const [name, value] of account.cookies) {
    await driver.manage().addCookie({ name, value, path: '/', httpOnly: name === 'sl_session' });
  }
  await driver.get(`${origin}/app/settings`);
  const input = await wait('section[aria-labelledby="profile"] input');
  const originalId = await input.getAttribute('id');
  // Record a successful lookup before simulating the markup change.
  const locator = By.id(originalId);
  await driver.findElement(locator);
  await driver.executeScript("arguments[0].id = 'profile-name-updated'", input);
  const oldIdExists = await driver.executeScript<boolean>(
    'return document.getElementById(arguments[0]) !== null',
    originalId,
  );
  assert.equal(oldIdExists, false);
  const healed = await driver.findElement(locator);
  assert.equal(await healed.getAttribute('id'), 'profile-name-updated');

  await healed.clear();
  await healed.sendKeys('Healed profile');
  const save = await wait('section[aria-labelledby="profile"] button[type="submit"]');
  await save.click();
  await driver.wait(
    async () => (await account.call('/auth/me')).result.data?.name === 'Healed profile',
    10000,
  );
  const report = { browser: 'Chrome', proxy, healed: true, oldIdExists, profileSaved: true };
  mkdirSync('test-results/selenium', { recursive: true });
  writeFileSync('test-results/selenium/simple-healing.json', JSON.stringify(report, null, 2));
  console.log('PASS Chrome + Healenium recovered the moved profile field and saved the profile');
} finally {
  try {
    await browser?.quit();
  } finally {
    await account.call('/account', 'DELETE', { password, confirmation: 'DELETE MY ACCOUNT' });
  }
}
