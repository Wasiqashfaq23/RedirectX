import { randomBytes } from 'node:crypto';
import { db } from '@scalelink/database';
import { env } from './config/env.js';
export async function bootstrap() {
  const existing = await db.customDomain.findUnique({ where: { hostname: env.PLATFORM_DOMAIN } });
  if (existing && !existing.platform) throw new Error('Platform domain conflicts with a custom domain claim');
  // Preserve the platform domain ID (and every existing link FK) when moving a local
  // installation to a public hostname. Never rewrite an existing custom-domain claim.
  if (!existing) {
    const platforms = await db.customDomain.findMany({ where: { platform: true }, select: { id: true } });
    if (platforms.length > 1)
      throw new Error('Multiple platform domains exist; choose the canonical domain before hosting');
    if (platforms.length === 1)
      await db.customDomain.update({
        where: { id: platforms[0].id },
        data: { hostname: env.PLATFORM_DOMAIN },
      });
  }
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
