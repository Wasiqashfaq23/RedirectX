/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API/CDP response envelopes are asserted at runtime. */
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { writeFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createClient, check, passed, password } from './helpers.js';
import { Browser } from './browser.js';
import { waitFor, sql, quote as q } from './runtime.js';
const owner = await createClient('browser-verification');
const browser = new Browser();
async function resetRate() {
  const { execFileSync } = await import('node:child_process');
  const key =
    'limit:api:' +
    createHash('sha256')
      .update('session:' + createHash('sha256').update(owner.cookies.get('sl_session')!).digest('hex'))
      .digest('hex');
  execFileSync('docker', ['compose', 'exec', '-T', 'redis', 'redis-cli', 'DEL', key]);
}
const api = async (path: string, method = 'GET', body?: unknown) => {
  const r = await owner.call(path, method, body);
  assert.ok(r.status < 300, JSON.stringify(r.result));
  return r.result.data;
};
try {
  const campaign = await api('/campaigns', 'POST', { name: 'Browser campaign', status: 'ACTIVE' });
  const link = await api('/links', 'POST', {
    title: 'Browser rules',
    destination: 'https://example.com/browser',
  });
  await api('/links', 'POST', { title: 'Browser second', destination: 'https://example.com/second' });
  const rules = ['First', 'Second'].map((name, i) => ({
    id: randomUUID(),
    name,
    priority: i,
    enabled: true,
    destination: `https://example.com/${name}`,
    conditions: { mode: 'AND', conditions: [{ field: 'country', operator: 'eq', value: 'US' }] },
  }));
  await api(`/links/${link.id}/rules`, 'PUT', { rules });
  await browser.start();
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
  await browser.go('/app/settings');
  await browser.until('Personal profile');
  mkdirSync('.artifacts/downloads', { recursive: true });
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7XcAAAAASUVORK5CYII=';
  writeFileSync('.artifacts/profile.png', Buffer.from(png, 'base64'));
  await browser.upload('input[type=file]', '.artifacts/profile.png');
  await waitFor(async () => (await api('/auth/me')).avatarUrl?.endsWith(png));
  await waitFor(
    async () => await browser.js('!!document.querySelector(\'img[alt="Your profile"]\')?.naturalWidth'),
  );
  check('profile image uploads, persists, and renders in browser', true);
  await browser.click('Notifications');
  await browser.until('Send optional email notifications');
  await browser.js(
    "document.querySelector('input[name=emailNotifications]').click();document.querySelector('input[name=health]').click()",
  );
  await browser.click('Save');
  await waitFor(async () => {
    const p = (await api('/auth/me')).preference;
    return p?.emailNotifications === false && p.categories.health === false;
  });
  check('per-category notification preferences save through UI', true);
  await browser.go(`/app/links/${link.id}`);
  await browser.until('Browser rules');
  await browser.click('Rules');
  await browser.until('Identical rule conditions detected');
  check('conflicting rules warning shown', true);
  await browser.js(
    "document.querySelectorAll('article[draggable]')[0].dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:new DataTransfer()}))",
  );
  await new Promise((r) => setTimeout(r, 100));
  await browser.js(
    "document.querySelectorAll('article[draggable]')[1].dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true}));document.querySelectorAll('article[draggable]')[1].dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:new DataTransfer()}))",
  );
  await browser.click('Save rules');
  await waitFor(async () => (await api(`/links/${link.id}/rules`))[0].name === 'Second');
  await browser.go(`/app/links/${link.id}`);
  await browser.click('Rules');
  await browser.until('Identical rule conditions detected');
  check(
    'drag/drop changes priority and survives reload',
    await browser.js("document.querySelector('input[aria-label=\"Rule name\"]').value==='Second'"),
  );
  await browser.go('/app/links');
  await browser.until('Browser second');
  await browser.js('document.querySelector(\'button[aria-label="Toggle table or grid"]\').click()');
  check(
    'grid view renders real links',
    await browser.js(
      "document.querySelectorAll('.link-grid article, .grid article, .link-card').length>0 || (!document.querySelector('table') && document.body.innerText.includes('Browser rules'))",
    ),
  );
  await browser.js('document.querySelector(\'button[aria-label="Toggle table or grid"]\').click()');
  await browser.js('document.querySelector(\'input[aria-label="Select all on this page"]\').click()');
  await browser.until('selected');
  await browser.click('Archive');
  await waitFor(async () => (await api('/links')).every((l: any) => l.status === 'ARCHIVED'));
  check('bulk selection and archive through UI persist', true);
  await api(`/links/${link.id}`, 'PATCH', { status: 'DRAFT' });
  await resetRate();
  await browser.go('/app/campaigns');
  await browser.until('UTM builder');
  await browser.fill('input[name=destination]', 'https://example.com/page?existing=1#section');
  await browser.fill('input[name=utm_source]', 'newsletter & friends');
  await browser.fill('input[name=utm_medium]', 'email');
  await browser.click('Build URL');
  await browser.until('Copy URL');
  const built = await browser.js(
    "[...document.querySelectorAll('pre')].find(e=>e.textContent.includes('utm_source')).textContent",
  );
  const url = new URL(built);
  check(
    'UTM builder encodes values and preserves query/fragment',
    url.searchParams.get('utm_source') === 'newsletter & friends' &&
      url.searchParams.get('existing') === '1' &&
      url.hash === '#section',
  );
  await browser.click('Create short link');
  await browser.until('Campaign');
  await browser.select('select[name=campaignId]', campaign.id);
  await browser.js("document.querySelector('[role=dialog] button[type=submit]').click()");
  await waitFor(async () =>
    (await api(`/links?campaignId=${campaign.id}`)).some((l: any) => l.destination === built),
  );
  check('UTM-to-short-link and campaign selection complete through UI', true);
  const comparison = await api('/campaigns','POST',{name:'Empty comparison',status:'ACTIVE'});
  const tracked=(await api(`/links?campaignId=${campaign.id}`))[0];
  await fetch(`http://localhost:4000/${tracked.code}`,{redirect:'manual'});
  await browser.go('/app/campaigns'); await browser.until('Compare campaigns');
  await browser.select('select[aria-label="Campaign 1"]',campaign.id);
  await browser.select('select[aria-label="Campaign 2"]',comparison.id);
  await waitFor(async()=>await browser.js("document.querySelectorAll('section.card .stat-value').length===2"));
  check('campaign comparison displays separate actual click counts',await browser.js("[...document.querySelectorAll('section.card .stat-value')].map(e=>e.textContent).join(',')==='1,0'"));
  await browser.go(`/app/analytics?campaignId=${campaign.id}`);await browser.until('CSV');await browser.click('CSV');
  const reportFile=await waitFor(async()=>readdirSync('.artifacts/downloads').find(n=>n.startsWith('scalelink-analytics')&&n.endsWith('.csv')));
  check('campaign report downloads through browser',readFileSync(`.artifacts/downloads/${reportFile}`,'utf8').includes('clicks'));
  await resetRate();
  await browser.go('/app/qr-codes');
  await browser.until('Create QR code');
  await browser.click('Create QR code');
  await browser.until('Center logo');
  await browser.fill('[role=dialog] input[required]', 'Uploaded logo QR');
  await browser.js(
    `(()=>{const e=[...document.querySelectorAll('[role=dialog] select')][0];e.value=${JSON.stringify(link.id)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
  );
  await browser.js(
    "(()=>{const label=[...document.querySelectorAll('label')].find(e=>e.textContent.includes('Error correction'));const e=label.querySelector('select');e.value='H';e.dispatchEvent(new Event('change',{bubbles:true}));})()",
  );
  await browser.upload('[role=dialog] input[type=file]', '.artifacts/profile.png');
  await browser.until('Remove logo');
  await browser.click('Save QR code');
  await waitFor(async () => (await api('/qr-codes')).some((x: any) => x.configuration.logo?.endsWith(png)));
  check('QR logo file upload persists through UI', true);
  // Key editor expiry and quotas.
  await resetRate();
  await browser.go('/app/developers');
  await browser.until('API keys');
  await browser.click('Create API key');
  await browser.fill('[role=dialog] input[name=name]', 'UI quota key');
  await browser.fill('[role=dialog] input[name=dailyQuota]', '17');
  await browser.fill('[role=dialog] input[name=rateLimit]', '9');
  await browser.fill('[role=dialog] input[name=expiresAt]', '2027-12-01T12:00');
  await browser.js("document.querySelector('[role=dialog] button[type=submit]').click()");
  await waitFor(async () =>
    (await api('/api-keys')).some(
      (k: any) => k.name === 'UI quota key' && k.dailyQuota === 17 && k.rateLimit === 9 && !!k.expiresAt,
    ),
  );
  check('API key expiry and quota form persists', true);
  // Seed only a test-owned failed delivery so the history/retry UI is deterministic.
  const hook = await api('/webhooks', 'POST', {
    name: 'UI history',
    url: 'https://example.com/webhook-test',
    events: ['link.created'],
  });
  const id = randomUUID();
  sql(
    `INSERT INTO "WebhookDelivery"(id,"webhookId","eventId",event,payload,status,attempts,"createdAt") VALUES (${q(id)},${q(hook.id)},${q(randomUUID())},'test','{}','FAILED',5,now());`,
  );
  await resetRate();
  await browser.go('/app/developers');
  await browser.until('Webhooks');
  await browser.click('Webhooks');
  await browser.until('UI history');
  await browser.click('Deliveries');
  await browser.until('FAILED');
  await browser.click('Retry');
  await waitFor(async () => sql(`SELECT attempts FROM "WebhookDelivery" WHERE id=${q(id)};`) !== '5');
  check('delivery history and manual retry work through UI', true);
  // Experiment CSV is generated from actual results, not sample data.
  const exp = await api(`/links/${link.id}/experiments`, 'POST', {
    name: 'UI export',
    variants: [
      { name: 'A', destination: 'https://example.com/a', weight: 50 },
      { name: 'B', destination: 'https://example.com/b', weight: 50 },
    ],
  });
  await browser.go('/app/experiments');
  await browser.until('UI export');
  await browser.js("[...document.querySelectorAll('summary')].find(e=>e.textContent.includes('Variant performance')).click()");
  await browser.until('Export results CSV');
  await browser.click('Export results CSV');
  await waitFor(async () => {
    const file = readdirSync('.artifacts/downloads').find(
      (n) => n.startsWith('experiment-results') && n.endsWith('.csv'),
    );
    return !!file && readFileSync(`.artifacts/downloads/${file}`, 'utf8').includes(exp.variants[0].id);
  });
  check('experiment result CSV downloads with real variant rows', true);
  console.log(`${passed.length} remaining browser assertions passed`);
} catch (error) {
  try {
    writeFileSync('.artifacts/browser-failure.txt', await browser.text());
  } catch {
    /* Browser may already be closed. */
  }
  throw error;
} finally {
  await browser.close();
  await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
