// Generated from inline controller request-body validators. Regenerate after controller changes.
import { z } from 'zod';
import { httpUrl, ipNetwork, rasterImage, password, email, linkInput, qrConfig } from '@scalelink/validation';
export const controllerBodySchemas: Record<string, z.ZodTypeAny> = {
  'post /auth/verify-email': z.object({ token: z.string().min(20) }),
  'post /auth/forgot-password': z.object({ email }),
  'post /auth/reset-password': z.object({ token: z.string(), password }),
  'post /auth/2fa/setup': z.object({ password: z.string() }),
  'post /auth/2fa/enable': z.object({ code: z.string() }),
  'post /auth/2fa/disable': z.object({ password: z.string(), code: z.string() }),
  'patch /account': z.object({
    name: z.string().trim().min(1).max(100).optional(),
    avatarUrl: rasterImage.nullable().optional(),
  }),
  'put /account/preferences': z.object({
    theme: z.enum(['light', 'dark', 'system']),
    timezone: z.string().refine((v) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: v });
        return true;
      } catch {
        return false;
      }
    }, 'Invalid time zone'),
    emailNotifications: z.boolean(),
    categories: z.record(z.boolean()),
  }),
  'post /account/email': z.object({ email, password: z.string() }),
  'post /account/password': z.object({ currentPassword: z.string(), password, code: z.string().optional() }),
  'delete /account': z.object({
    confirmation: z.literal('DELETE MY ACCOUNT'),
    password: z.string(),
    code: z.string().optional(),
  }),
  'post /workspaces/invitations/respond': z.object({ token: z.string(), accept: z.boolean() }),
  'put /workspaces/current/settings': z.object({
    requireApproval: z.boolean().optional(),
    retentionDays: z.number().int().min(7).max(730).optional(),
    defaultDomainId: z.string().nullable().optional(),
    defaultExpiryDays: z.number().int().min(1).max(3650).nullable().optional(),
    prohibitedDomains: z.array(z.string().max(253)).max(200).optional(),
    allowedCountries: z.array(z.string().length(2)).optional(),
    blockedCountries: z.array(z.string().length(2)).optional(),
    ipAllowlist: z.array(ipNetwork).max(100).optional(),
    ipBlocklist: z.array(ipNetwork).max(100).optional(),
  }),
  'post /workspaces/current/invitations': z.object({ email, role: z.enum(['ADMIN', 'EDITOR', 'VIEWER']) }),
  'patch /workspaces/current/members/{userId}': z.object({ role: z.enum(['ADMIN', 'EDITOR', 'VIEWER']) }),
  'post /workspaces/current/transfer': z.object({ userId: z.string() }),
  'delete /workspaces/current': z.object({ confirmation: z.literal('DELETE WORKSPACE') }),
  'post /links/import': z.object({ csv: z.string().max(1000000) }),
  'post /links/bulk': z.object({
    ids: z.array(z.string()).min(1).max(100),
    changes: linkInput.partial().omit({ code: true, domainId: true }),
  }),
  'put /links/{id}/favorite': z.object({ favorite: z.boolean() }),
  'delete /links/{id}': z.object({ confirmation: z.literal('DELETE') }),
  'post /links/{id}/simulate': z.object({
    country: z.string().optional(),
    region: z.string().optional(),
    device: z.string().optional(),
    os: z.string().optional(),
    browser: z.string().optional(),
    language: z.string().optional(),
    date: z.string().optional(),
    time: z.string().optional(),
    weekday: z.string().optional(),
    referrer: z.string().optional(),
    query: z.record(z.string()).optional(),
  }),
  'patch /experiments/{id}': z.object({
    status: z.enum(['RUNNING', 'PAUSED', 'STOPPED', 'SCHEDULED']),
    winnerId: z.string().optional(),
  }),
  'post /conversions': z.object({
    linkId: z.string(),
    eventKey: z.string().min(1).max(200),
    goal: z.string().min(1).max(100),
    value: z.number().min(0).max(1e9).default(0),
    clickEventId: z.string().optional(),
  }),
  'post /approvals/{id}/decision': z.object({
    decision: z.enum(['APPROVED', 'REJECTED', 'CHANGES_REQUESTED']),
    comment: z.string().min(1).max(2000),
  }),
  'post /folders': z.object({ name: z.string().min(1).max(100), parentId: z.string().nullable().optional() }),
  'patch /folders/{id}': z.object({
    name: z.string().min(1).max(100).optional(),
    parentId: z.string().nullable().optional(),
  }),
  'post /tags': z.object({ name: z.string().min(1).max(50), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
  'patch /tags/{id}': z.object({
    name: z.string().min(1).max(50).optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
  }),
  'put /campaigns/{id}/links': z.object({
    linkIds: z.array(z.string()).max(100),
    replace: z.boolean().default(false),
  }),
  'post /qr-codes': z.object({
    linkId: z.string(),
    title: z.string().min(1).max(200),
    description: z.string().max(2000).default(''),
    configuration: qrConfig,
  }),
  'post /qr-codes/bulk': z.object({ linkIds: z.array(z.string()).min(1).max(100), configuration: qrConfig }),
  'patch /qr-codes/{id}': z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
    configuration: qrConfig.optional(),
    archived: z.boolean().optional(),
  }),
  'post /reports': z.object({ name: z.string().min(1).max(100), filters: z.record(z.string()) }),
  'post /reports/{id}/share': z.object({ days: z.number().int().min(1).max(90).default(7) }),
  'post /reports/{id}/schedules': z.object({
    recipient: z.string().email(),
    intervalDays: z.number().int().min(1).max(90),
  }),
  'post /domains': z.object({
    hostname: z
      .string()
      .toLowerCase()
      .regex(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
    verificationMethod: z.enum(['TXT', 'CNAME']).default('TXT'),
  }),
  'patch /domains/{id}': z.object({
    fallbackUrl: httpUrl.nullable().optional(),
    errorMessage: z.string().max(300).nullable().optional(),
  }),
  'put /links/{id}/monitoring': z.object({
    enabled: z.boolean(),
    intervalMinutes: z.number().int().min(15).max(10080),
  }),
  'post /security/links/{id}/moderate': z.object({
    action: z.enum(['QUARANTINE', 'RESTORE']),
    reason: z.string().min(5).max(2000),
    abuseReportId: z.string().optional(),
  }),
  'post /api-keys': z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).default(''),
    scopes: z.array(z.enum(['read', 'write', 'conversions'])).min(1),
    expiresAt: z.string().datetime().nullable().optional(),
    dailyQuota: z.number().int().min(1).max(1000000).default(10000),
    rateLimit: z.number().int().min(1).max(1000).default(120),
  }),
  'patch /notifications/{id}': z.object({ read: z.boolean().optional(), dismiss: z.boolean().optional() }),
  'post /abuse': z.object({
    url: httpUrl,
    reason: z.enum(['phishing', 'malware', 'spam', 'other']),
    details: z.string().min(10).max(3000),
    reporterEmail: z.string().email().optional(),
  }),
  'patch /admin/users/{id}': z.object({ suspended: z.boolean(), reason: z.string().min(5).max(2000) }),
  'patch /admin/workspaces/{id}': z.object({ suspended: z.boolean(), reason: z.string().min(5).max(2000) }),
  'post /admin/links/{id}/moderate': z.object({
    action: z.enum(['QUARANTINE', 'RESTORE']),
    reason: z.string().min(5).max(2000),
  }),
  'patch /admin/abuse/{id}': z.object({ status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']) }),
  'post /admin/blocked-domains': z.object({
    hostname: z
      .string()
      .toLowerCase()
      .regex(/^[a-z0-9.-]+$/),
    reason: z.string().min(5).max(2000),
  }),
  'patch /admin/settings': z.object({
    registrationEnabled: z.boolean().optional(),
    authRateLimit: z.number().int().min(1).max(1000).optional(),
    creationRateLimit: z.number().int().min(1).max(10000).optional(),
    apiRateLimit: z.number().int().min(1).max(10000).optional(),
  }),
  'post /qr-codes/{id}/pdf': z.object({
    image: z
      .string()
      .max(900000)
      .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/),
  }),
};
