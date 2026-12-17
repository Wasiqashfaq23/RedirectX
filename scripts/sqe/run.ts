/* SQE case-suite entry point: executes registered cases and writes the register with real statuses. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { executed, record, seed, summarize, teardown, writeRegister } from './lib.js';
import { accounts } from './cases/accounts.js';
import { workspaces } from './cases/workspaces.js';
import { links } from './cases/links.js';
import { redirects } from './cases/redirects.js';
import { analytics, experimentsCampaigns } from './cases/analytics.js';
import { webhooks } from './cases/webhooks.js';
import { admin, integrations, platform } from './cases/integrations.js';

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

const ids = all.map((c) => c.id);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicates.length) throw new Error(`Duplicate case ids: ${duplicates.join(', ')}`);

mkdirSync('test-results/cases', { recursive: true });
console.log(`SQE case suite: ${all.length} registered cases`);
const ctx = await seed();
try {
  for (const def of all) await record(def, ctx);
} finally {
  await teardown(ctx);
}
writeFileSync('docs/08-test-cases.csv', writeRegister('docs/08-test-cases.csv'));
const counts = summarize();
writeFileSync(
  'test-results/cases/results.json',
  JSON.stringify({ generatedAt: new Date().toISOString(), total: all.length, counts, results: executed }, null, 2),
);
console.log(`SQE case suite summary: ${JSON.stringify(counts)}`);
