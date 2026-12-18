import { z } from 'zod';
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().url(),
  APP_ORIGIN: z
    .string()
    .url()
    .transform((value) => new URL(value).origin),
  APP_EXTRA_ORIGINS: z.string().default(''),
  PUBLIC_API_URL: z.string().url(),
  SHORT_BASE_URL: z.string().url(),
  PLATFORM_DOMAIN: z.string().min(1),
  ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
  VISITOR_HASH_KEY: z.string().min(64),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  TRUST_GEO_HEADERS: z.enum(['true', 'false']).default('false'),
  REPUTATION_MODE: z.enum(['local', 'external']).default('local'),
  REPUTATION_URL: z.string().optional(),
  REPUTATION_API_KEY: z.string().optional(),
});
export const env = envSchema.parse(process.env);
export const appOrigins = new Set([
  env.APP_ORIGIN,
  ...env.APP_EXTRA_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => new URL(origin).origin),
]);
if (env.NODE_ENV === 'production' && !env.APP_ORIGIN.startsWith('https://'))
  throw new Error('Production APP_ORIGIN must use HTTPS');

if (env.ENCRYPTION_KEY === env.VISITOR_HASH_KEY)
  throw new Error('Use separate encryption and visitor hashing keys');
if (
  new URL(env.SHORT_BASE_URL).hostname !== env.PLATFORM_DOMAIN ||
  new URL(env.SHORT_BASE_URL).pathname !== '/'
)
  throw new Error('SHORT_BASE_URL must use PLATFORM_DOMAIN with no path');
if (env.NODE_ENV === 'production' && !env.SHORT_BASE_URL.startsWith('https://'))
  throw new Error('Production short links must use HTTPS');
