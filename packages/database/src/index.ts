import { PrismaClient } from '@prisma/client';
export const db = new PrismaClient();
export { Prisma, Role, LinkStatus } from '@prisma/client';
export type * from '@prisma/client';
