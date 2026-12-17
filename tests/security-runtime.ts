/** Fail-closed config, credential redaction and real shutdown behavior; never deletes volumes. */
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { check, passed, createClient, password, base } from './helpers.js';
import { sql, quote as q, waitFor, workerJob } from './runtime.js';
const envCases = [
  ['ENCRYPTION_KEY', 'bad'],
  ['VISITOR_HASH_KEY', 'short'],
  ['TRUST_PROXY_HOPS', '99'],
  ['TRUST_GEO_HEADERS', 'yes'],
  ['GEO_COUNTRY_DB', '/missing/country.csv'],
];
for (const [name, value] of envCases) {
  const result = spawnSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      '-e',
      `${name}=${value}`,
      'api',
      'node',
      '--input-type=module',
      '-e',
      "await import('./apps/api/dist/config/env.js');await import('./apps/api/dist/services/geography.js')",
    ],
    { encoding: 'utf8' },
  );
  check(`invalid ${name} prevents startup`, result.status !== 0);
}
const owner = await createClient('security-final');
const call = async (path: string, method = 'GET', body?: unknown) => {
  const r = await owner.call(path, method, body);
  assert.ok(r.status < 300, JSON.stringify(r.result));
  return r.result.data;
};
try {
  const link = await call('/links', 'POST', {
    title: 'Retention fixture',
    destination: 'https://example.com',
  });
  await call('/workspaces/current/settings', 'PUT', { retentionDays: 7 });
  const stamp = q(owner.workspace),
    lid = q(link.id),
    old = q(randomUUID()),
    recent = q(randomUUID());
  sql(`INSERT INTO "AnalyticsAggregate"(id,"workspaceId","linkId",hour,clicks) VALUES(${old},${stamp},${lid},now()-interval '8 days',2),(${recent},${stamp},${lid},now()-interval '6 days',1);
 INSERT INTO "ConversionEvent"(id,"workspaceId","linkId","eventKey",goal,"createdAt") VALUES(${q(randomUUID())},${stamp},${lid},'old','sale',now()-interval '8 days'),(${q(randomUUID())},${stamp},${lid},'recent','sale',now()-interval '6 days');
 INSERT INTO "HealthCheckResult"(id,"linkId",status,"latencyMs","checkedAt") VALUES(${q(randomUUID())},${lid},'HEALTHY',1,now()-interval '8 days'),(${q(randomUUID())},${lid},'HEALTHY',1,now()-interval '6 days');`);
  workerJob('retention');
  for (const table of ['AnalyticsAggregate', 'ConversionEvent'])
    check(
      `retention purges old ${table} and keeps recent`,
      sql(`SELECT count(*) FROM "${table}" WHERE "workspaceId"=${stamp};`) === '1',
    );
  check(
    'retention purges old health history and keeps recent',
    sql(`SELECT count(*) FROM "HealthCheckResult" WHERE "linkId"=${lid};`) === '1',
  );
  workerJob('retention');
  check(
    'retention is idempotent',
    sql(`SELECT count(*) FROM "AnalyticsAggregate" WHERE "workspaceId"=${stamp};`) === '1',
  );
  // Real HTTP health transitions and both persistent notification categories.
  await call(`/links/${link.id}`,'PATCH',{destination:`https://example.com/scalelink-missing-${randomUUID()}`});
  await call(`/links/${link.id}/check`,'POST',{});
  await waitFor(async()=>sql(`SELECT "healthStatus" FROM "Link" WHERE id=${lid};`)==='BROKEN',45);
  await waitFor(async()=>sql(`SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='Destination is unhealthy';`)!=='0');
  check('broken destination change notification delivered',true);
  await call(`/links/${link.id}`,'PATCH',{destination:'https://example.com/'});
  // The destination is a real public URL: retry bounded on transient resolver/network stalls.
  let recovered=false;
  for(let attempt=0;attempt<3&&!recovered;attempt++){
    await call(`/links/${link.id}/check`,'POST',{});
    try{await waitFor(async()=>sql(`SELECT "healthStatus" FROM "Link" WHERE id=${lid};`)==='HEALTHY',45);recovered=true}
    catch{recovered=false}
  }
  assert.ok(recovered,'destination recovery observed within three checks');
  await waitFor(async()=>sql(`SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='Destination recovered';`)!=='0');
  check('destination recovery notification delivered',true);
  // Verify preference enforcement using the real worker notification handler and queue.
  await call('/account/preferences', 'PUT', {
    theme: 'system',
    timezone: 'UTC',
    emailNotifications: false,
    categories: { health: false, links: true },
  });
  const invoke = (category: string, title: string) =>
    execFileSync(
      'node',
      [
        '--env-file=.env',
        '--conditions=development',
        '--input-type=module',
        '-e',
        `const {notification}=await import('./apps/worker/dist/jobs/events.js');await notification(${JSON.stringify({ userId: owner.userId, workspaceId: owner.workspace, category, title, body: 'Verification fixture', dedupeKey: randomUUID() })});const {queue,redis,smtp}=await import('./apps/worker/dist/context.js');await queue.close();await redis.quit();smtp.close();const {db}=await import('./packages/database/dist/index.js');await db.$disconnect();`,
      ],
      { encoding: 'utf8' },
    );
  invoke('health', 'Suppressed fixture');
  invoke('links', 'In-app only fixture');
  check(
    'disabled category suppresses notification',
    sql(
      `SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='Suppressed fixture';`,
    ) === '0',
  );
  check(
    'email disabled still allows enabled in-app category',
    sql(
      `SELECT count(*) FROM "Notification" WHERE "userId"=${q(owner.userId)} AND title='In-app only fixture';`,
    ) === '1',
  );
  const historyCount=Number(sql(`SELECT count(*) FROM "HealthCheckResult" WHERE "linkId"=${lid};`));
  // A bounded shutdown check with actual queued work. Native dev topology: the worker is a process,
  // not a compose service, so spawn a disposable worker and signal it directly.
  const { spawn } = await import('node:child_process');
  const workerProcess = spawn(process.execPath, ['--env-file=.env', '--import', 'tsx', 'apps/worker/src/index.ts'], {
    env: { ...process.env, NODE_OPTIONS: '--conditions=development' },
    stdio: 'ignore',
  });
  await new Promise((r) => setTimeout(r, 3000));
  await call(`/links/${link.id}/check`, 'POST', {});
  workerProcess.kill('SIGTERM');
  const exitCode = await new Promise<number | null>((resolve) => workerProcess.once('exit', resolve));
  check('worker SIGTERM with queued work exits cleanly', exitCode === 0);
  await waitFor(
    async () => Number(sql(`SELECT count(*) FROM "HealthCheckResult" WHERE "linkId"=${lid};`)) > historyCount,
    45,
  );
  check('worker processes queued work after restart', true);
  check('API stays healthy during worker restart', (await fetch(`${base}/health`)).ok);
  execFileSync('docker',['compose','exec','-T','redis','sh','-c','redis-cli --scan --pattern "limit:auth:*" | xargs -r redis-cli DEL'],{stdio:'pipe'});
  const authLimit=Number(sql('SELECT "authRateLimit" FROM "PlatformSettings" WHERE id=\'platform\';'));
  let limited=false;
  for(let i=0;i<=authLimit;i++){
    const response=await fetch(`${base}/api/v1/auth/login`,{method:'POST',headers:{Origin:'http://localhost:5173','Content-Type':'application/json'},body:JSON.stringify({email:`absent-${randomUUID()}@example.test`,password:'Invalid-test-password'})});
    if(response.status===429){limited=true;break;}
  }
  check('configured authentication rate limit rejects excess attempts',limited);
  console.log(`${passed.length} security/runtime assertions passed`);
} finally {
  await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
