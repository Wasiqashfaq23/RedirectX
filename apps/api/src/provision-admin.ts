import argon2 from 'argon2';
import { db } from '@scalelink/database';
import { email, password } from '@scalelink/validation';
const address = email.parse(process.env.ADMIN_EMAIL);
const existing = await db.user.findUnique({ where: { email: address } });
if (existing) {
  await db.user.update({ where: { id: existing.id }, data: { platformAdmin: true } });
  console.log('Existing account promoted. Password and verification status preserved.');
} else {
  const secret = password.parse(process.env.ADMIN_PASSWORD);
  const user = await db.user.create({
    data: {
      email: address,
      name: 'Platform administrator',
      passwordHash: await argon2.hash(secret, { type: argon2.argon2id }),
      platformAdmin: true,
      emailVerifiedAt: new Date(),
      preference: { create: {} },
    },
  });
  await db.workspace.create({
    data: {
      name: 'Administration',
      slug: `admin-${user.id}`,
      ownerId: user.id,
      personal: true,
      members: { create: { userId: user.id, role: 'OWNER' } },
      settings: { create: {} },
    },
  });
  console.log(
    'Administrator provisioned. Remove ADMIN_PASSWORD from the environment and enable two-factor authentication.',
  );
}
await db.$disconnect();
