import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
const db = new PrismaClient();
if (process.env.NODE_ENV === 'production') throw new Error('Development seed is disabled in production');
const hostname = process.env.PLATFORM_DOMAIN;
if (!hostname) throw new Error('PLATFORM_DOMAIN is required');
await db.customDomain.upsert({
  where: { hostname },
  create: {
    hostname,
    platform: true,
    verifiedAt: new Date(),
    verificationToken: randomBytes(32).toString('hex'),
  },
  update: {},
});
await db.platformSettings.upsert({ where: { id: 'platform' }, create: {}, update: {} });
console.log(
  'Development platform configuration created. No users, passwords, links, or analytics were fabricated.',
);
await db.$disconnect();
