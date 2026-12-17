import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { record, seed, teardown, type Ctx } from '../../scripts/sqe/lib';
import { accounts } from '../../scripts/sqe/cases/accounts';
import { workspaces } from '../../scripts/sqe/cases/workspaces';
import { links } from '../../scripts/sqe/cases/links';
import { redirects } from '../../scripts/sqe/cases/redirects';
import { analytics, experimentsCampaigns } from '../../scripts/sqe/cases/analytics';
import { webhooks } from '../../scripts/sqe/cases/webhooks';
import { admin, integrations, platform } from '../../scripts/sqe/cases/integrations';

const all = [
  ...accounts,
  ...workspaces,
  ...links,
  ...redirects,
  ...analytics,
  ...experimentsCampaigns,
  ...webhooks,
  ...integrations,
  ...admin,
  ...platform,
];

let ctx: Ctx;
const finished: Awaited<ReturnType<typeof record>>[] = [];

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  mkdirSync('test-results/playwright', { recursive: true });
  ctx = await seed();
});

test.afterAll(async () => {
  try {
    await teardown(ctx);
  } finally {
    writeFileSync(
      'test-results/playwright/case-results.json',
      JSON.stringify(
        {
          runner: '@playwright/test',
          generatedAt: new Date().toISOString(),
          total: finished.length,
          caseIds: all.map((c) => c.id),
          results: finished,
        },
        null,
        2,
      ),
    );
  }
});

for (const def of all) {
  test(`${def.id} ${def.title}`, async () => {
    const result = await record(def, ctx);
    finished.push(result);
    expect(result.status, `${def.id} :: ${result.notes || 'case failed'}`).toBe('PASS');
  });
}
