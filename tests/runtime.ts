import { execFileSync } from 'node:child_process';
export function sql(statement: string) {
  return execFileSync(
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
    { input: statement, encoding: 'utf8' },
  ).trim();
}
export const quote = (v: string) => "'" + v.replaceAll("'", "''") + "'";
export async function waitFor<T>(fn: () => Promise<T | undefined | false>, seconds = 30): Promise<T> {
  for (let i = 0; i < seconds; i++) {
    const value = await fn();
    if (value) return value;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Timed out waiting for verified condition');
}
export function workerJob(name: 'sweep' | 'retention') {
  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'worker',
      'node',
      '--input-type=module',
      '-e',
      `const {${name}}=await import('./apps/worker/dist/jobs/scheduler.js'); await ${name}(); const {queue,redis,smtp}=await import('./apps/worker/dist/context.js');await queue.close();await redis.quit();smtp.close(); const {db}=await import('./packages/database/dist/index.js');await db.$disconnect();`,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
}
