import { createDecipheriv } from 'node:crypto';
import { Redis } from 'ioredis';
import { Queue } from 'bullmq';
import nodemailer from 'nodemailer';
import { pino } from 'pino';
import { z } from 'zod';
export const env = z
  .object({
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().url(),
    ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
    SMTP_HOST: z.string(),
    SMTP_PORT: z.coerce.number().default(1025),
    SMTP_SECURE: z.enum(['true', 'false']).default('false'),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM: z.string(),
    APP_ORIGIN: z.string().url(),
  })
  .parse(process.env);
export const logger = pino();
export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
export const queue = new Queue('scalelink', {
  connection: redis,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 500,
    removeOnFail: 2000,
  },
});
export const attachmentsSchema = z
  .array(
    z.object({
      filename: z.string().max(100),
      content: z.string().max(5000000),
      encoding: z.literal('base64'),
      contentType: z.enum(['text/csv', 'application/pdf']),
    }),
  )
  .max(2)
  .optional();
export const smtp = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE === 'true',
  ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
  connectionTimeout: 10000,
  socketTimeout: 20000,
});
export function decrypt(value: string) {
  const b = Buffer.from(value, 'base64');
  const c = createDecipheriv('aes-256-gcm', Buffer.from(env.ENCRYPTION_KEY, 'hex'), b.subarray(0, 12));
  c.setAuthTag(b.subarray(-16));
  return Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString();
}
