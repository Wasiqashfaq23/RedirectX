import { mkdirSync, writeFileSync } from 'node:fs';
import { Builder, By, until, type WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const proxyUrl = process.env.HEALENIUM_PROXY_URL ?? 'http://127.0.0.1:18085';
const baseUrl = process.env.WEB_URL ?? 'http://localhost:5173';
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

let outcome: Record<string, unknown> = {
  tool: 'Selenium WebDriver through Healenium proxy',
  proxyUrl,
  originalLocator: 'By.css(#heal-target)',
  mutatedId: 'heal-target-moved',
  healed: false,
};

try {
  await driver.get(`${baseUrl}/login`);
  const original = await driver.wait(until.elementLocated(By.css('input[type=email]')), timeout);
  await driver.executeScript("arguments[0].setAttribute('id', 'heal-target')", original);
  const saved = await driver.findElement(By.css('#heal-target'));
  const originalType = await saved.getAttribute('type');
  await driver.executeScript("arguments[0].setAttribute('id', 'heal-target-moved')", original);
  const directMatch = await driver.executeScript<boolean>(
    "return document.querySelector('#heal-target') !== null",
  );
  const started = Date.now();
  let healedElement;
  let healError = '';
  try {
    healedElement = await driver.findElement(By.css('#heal-target'));
  } catch (error) {
    healError = error instanceof Error ? error.message.split('\n')[0] : String(error);
  }
  if (healedElement) {
    const healedTag = await healedElement.getTagName();
    const healedId = await healedElement.getAttribute('id');
    const healedType = await healedElement.getAttribute('type');
    outcome = {
      ...outcome,
      originalType,
      directMatchAfterMutation: directMatch,
      healed: true,
      healedTag,
      healedId,
      healedType,
      durationMs: Date.now() - started,
    };
  } else {
    outcome = {
      ...outcome,
      originalType,
      directMatchAfterMutation: directMatch,
      healed: false,
      error: healError,
      durationMs: Date.now() - started,
    };
  }
} finally {
  mkdirSync('test-results/selenium', { recursive: true });
  writeFileSync(
    'test-results/selenium/healenium-heal.json',
    JSON.stringify({ generatedAt: new Date().toISOString(), ...outcome }, null, 2),
  );
  await driver.quit();
}

console.log(JSON.stringify(outcome, null, 2));
if (!outcome.healed) process.exitCode = 1;
