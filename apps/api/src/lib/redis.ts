import { Redis } from 'ioredis';
import { Queue } from 'bullmq';
import { env } from '../config/env.js';
export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
export const jobs = new Queue('scalelink', {
  connection: redis,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 500,
    removeOnFail: 2000,
  },
});
export async function limit(key: string, max: number, seconds: number) {
  const count = (await redis.eval(
    "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",
    1,
    `limit:${key}`,
    seconds,
  )) as number;
  return { allowed: count <= max, remaining: Math.max(0, max - count) };
}
export async function invalidateLink(domainId: string, code: string) {
  await redis.del(`link:${domainId}:${code}`);
}
