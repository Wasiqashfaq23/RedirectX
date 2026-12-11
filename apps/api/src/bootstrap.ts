import { randomBytes } from 'node:crypto';
import { db } from '@scalelink/database';
import { env } from './config/env.js';
export async function bootstrap() {
  const existing = await db.customDomain.findUnique({ where: { hostname: env.PLATFORM_DOMAIN } });
  if (existing && !existing.platform) throw new Error('Platform domain conflicts with a custom domain claim');
  await db.customDomain.upsert({
    where: { hostname: env.PLATFORM_DOMAIN },
    create: {
      hostname: env.PLATFORM_DOMAIN,
      platform: true,
      verifiedAt: new Date(),
      verificationToken: randomBytes(32).toString('hex'),
    },
    update: {},
  });
  await db.platformSettings.upsert({ where: { id: 'platform' }, create: {}, update: {} });
}
