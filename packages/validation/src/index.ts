import { z } from 'zod';
import {
  reservedCodes,
  statuses,
  validNetwork,
  validRasterDataUrl,
  contrastRatio,
  type ConditionGroup,
} from '@scalelink/shared';
export const httpUrl = z
  .string()
  .trim()
  .max(4096)
  .url()
  .refine((value) => {
    try {
      const u = new URL(value);
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
    } catch {
      return false;
    }
  }, 'Use an HTTP or HTTPS URL without embedded credentials');
export const ipNetwork = z.string().max(64).refine(validNetwork, 'Use an IP address or CIDR range');
export const rasterImage = z
  .string()
  .max(300000)
  .refine(validRasterDataUrl, 'Use a valid PNG, JPEG or WebP image');
export const password = z.string().min(12).max(128);
export const email = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const registration = z.object({ name: z.string().trim().min(1).max(100), email, password });
export const login = z.object({
  email,
  password: z.string().min(1).max(128),
  remember: z.boolean().default(false),
  code: z.string().max(100).optional(),
});
export const alias = z
  .string()
  .regex(/^[A-Za-z0-9_-]{3,64}$/)
  .refine((v) => !reservedCodes.has(v.toLowerCase()), 'This alias is reserved');
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().max(200).default(''),
});
export const condition = z.object({
  field: z
    .string()
    .regex(
      /^(country|region|device|os|browser|language|date|time|weekday|referrer|query\.[a-zA-Z0-9_-]{1,64})$/,
    ),
  operator: z.enum(['eq', 'neq', 'contains', 'not_contains', 'gt', 'lt', 'in', 'not_in']),
  value: z.union([z.string().min(1).max(500), z.array(z.string().min(1).max(500)).min(1).max(100)]),
});
const group: z.ZodType<ConditionGroup> = z.lazy(() =>
  z.object({
    mode: z.enum(['AND', 'OR']),
    conditions: z.array(condition).max(30),
    groups: z.array(group).max(10).optional(),
  }),
);
export const ruleGroup = group.refine((g) => {
  const walk = (n: ConditionGroup, d: number): boolean =>
    d <= 4 &&
    (n.conditions.length > 0 || !!n.groups?.length) &&
    (n.groups ?? []).every((c) => walk(c, d + 1));
  return walk(g, 0);
}, 'Rules require conditions and at most four nesting levels');
export const rule = z.object({
  name: z.string().min(1).max(100),
  priority: z.number().int().min(0).max(100),
  enabled: z.boolean().default(true),
  destination: httpUrl,
  conditions: ruleGroup,
});
export const utmSchema = z.object({
  utm_source: z.string().max(200).optional(),
  utm_medium: z.string().max(200).optional(),
  utm_campaign: z.string().max(200).optional(),
  utm_term: z.string().max(200).optional(),
  utm_content: z.string().max(200).optional(),
});
export const linkInput = z.object({
  destination: httpUrl,
  code: alias.optional(),
  title: z.string().max(200).default(''),
  description: z.string().max(2000).default(''),
  domainId: z.string().optional(),
  folderId: z.string().nullable().optional(),
  campaignId: z.string().nullable().optional(),
  tags: z.array(z.string()).max(30).default([]),
  status: z.enum(statuses).default('ACTIVE'),
  startsAt: z.string().datetime().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  maxClicks: z.number().int().min(1).max(2147483647).nullable().optional(),
  password: password.nullable().optional(),
  oneTime: z.boolean().default(false),
  fallbackUrl: httpUrl.nullable().optional(),
  preview: z.boolean().default(false),
  conversionTracking: z.boolean().default(false),
  pinned: z.boolean().default(false),
  allowedCountries: z
    .array(z.string().regex(/^[A-Z]{2}$/))
    .max(250)
    .default([]),
  blockedCountries: z
    .array(z.string().regex(/^[A-Z]{2}$/))
    .max(250)
    .default([]),
  ipAllowlist: z.array(ipNetwork).max(100).default([]),
  ipBlocklist: z.array(ipNetwork).max(100).default([]),
  utm: utmSchema.default({}),
  useUnhealthyFallback: z.boolean().default(false),
});
export const workspaceInput = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().regex(/^[a-z0-9-]{3,64}$/),
  description: z.string().max(2000).default(''),
  logoUrl: httpUrl.nullable().optional(),
});
export const campaignInput = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).default(''),
  objective: z.string().max(1000).default(''),
  status: z.enum(['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED']).default('DRAFT'),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  tags: z.array(z.string().max(50)).max(30).default([]),
});
export const experimentInput = z.object({
  name: z.string().min(1).max(100),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  variants: z
    .array(
      z.object({
        name: z.string().min(1).max(100),
        destination: httpUrl,
        weight: z.number().int().min(0).max(100),
      }),
    )
    .min(2)
    .max(10)
    .refine((v) => v.reduce((s, x) => s + x.weight, 0) === 100, 'Weights must total 100%'),
});
export const qrConfig = z
  .object({
    foreground: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .default('#111827'),
    background: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .default('#ffffff'),
    style: z.enum(['square', 'rounded', 'dots']).default('square'),
    size: z.number().int().min(128).max(2048).default(512),
    errorCorrection: z.enum(['L', 'M', 'Q', 'H']).default('H'),
    logo: rasterImage.nullable().optional(),
    frame: z.boolean().default(false),
    cta: z.string().max(80).default('Scan to visit'),
  })
  .refine(
    (c) => contrastRatio(c.foreground, c.background) >= 3,
    'QR foreground and background need a contrast ratio of at least 3:1',
  )
  .refine((c) => !c.logo || ['Q', 'H'].includes(c.errorCorrection), 'Logos require Q or H error correction');
