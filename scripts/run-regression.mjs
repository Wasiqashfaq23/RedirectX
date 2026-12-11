/* global process, console, fetch */
/** Local regression runner. Temporary administrator credentials stay in memory, never in files/argv. */
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
if (process.env.ALLOW_INTEGRATION_TESTS !== '1') throw Error('Set ALLOW_INTEGRATION_TESTS=1');
const email = `regression-admin-${randomUUID()}@example.test`,
  password = `Test-${randomUUID()}`;
const env = {
  ...process.env,
  ADMIN_EMAIL: email,
  ADMIN_PASSWORD: password,
  TEST_ADMIN_EMAIL: email,
  TEST_ADMIN_PASSWORD: password,
};
const sql = (s) =>
  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'postgres',
      'sh',
      '-c',
      'psql -v ON_ERROR_STOP=1 -qtAU "$POSTGRES_USER" "$POSTGRES_DB"',
    ],
    { input: s, encoding: 'utf8' },
  ).trim();
const originalAuthRate = Number(sql('SELECT "authRateLimit" FROM "PlatformSettings" WHERE id=\'platform\';'));
const originalCreationRate = Number(
  sql('SELECT "creationRateLimit" FROM "PlatformSettings" WHERE id=\'platform\';'),
);
const resetAuth = () =>
  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'redis',
      'sh',
      '-c',
      'redis-cli --scan --pattern "limit:auth:*" | xargs -r redis-cli DEL',
    ],
    { stdio: 'pipe' },
  );
execFileSync(
  'docker',
  [
    'compose',
    'exec',
    '-T',
    '-e',
    'ADMIN_EMAIL',
    '-e',
    'ADMIN_PASSWORD',
    'api',
    'node',
    'apps/api/dist/provision-admin.js',
  ],
  { env, stdio: 'pipe' },
);
sql('UPDATE "PlatformSettings" SET "authRateLimit"=100 WHERE id=\'platform\';');
try {
  for (const suite of ['test:integration', 'test:e2e', 'test:scheduled']) {
    resetAuth();
    const output = createWriteStream(`.artifacts/${suite.replace(':', '-')}.log`);
    const code = await new Promise((resolve) => {
      const p = spawn('pnpm', [suite], { env, stdio: ['ignore', 'pipe', 'pipe'] });
      p.stdout.pipe(output);
      p.stderr.pipe(output);
      p.on('close', resolve);
    });
    console.log(`${suite}: ${code === 0 ? 'PASS' : 'FAIL'} (details in ignored .artifacts/)`);
    if (code !== 0) throw Error(`${suite} failed`);
  }
} finally {
  sql(`UPDATE "PlatformSettings" SET "creationRateLimit"=${originalCreationRate},"authRateLimit"=${originalAuthRate} WHERE id='platform';`);
  resetAuth();
  const r = await fetch('http://localhost:4000/api/v1/auth/login', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const cookies = r.headers.getSetCookie().map((c) => c.split(';')[0]);
  await fetch('http://localhost:4000/api/v1/account', {
    method: 'DELETE',
    headers: {
      Origin: 'http://localhost:5173',
      'Content-Type': 'application/json',
      Cookie: cookies.join('; '),
      'X-CSRF-Token': cookies.find((c) => c.startsWith('sl_csrf='))?.slice(8) ?? '',
    },
    body: JSON.stringify({ password, confirmation: 'DELETE MY ACCOUNT' }),
  });
}
