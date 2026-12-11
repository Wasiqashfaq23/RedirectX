import { controllerBodySchemas } from './controller-body-schemas.js';
import { z } from 'zod';
import {
  registration,
  login,
  linkInput,
  workspaceInput,
  campaignInput,
  experimentInput,
  rule,
  qrConfig,
  password,
  email,
  httpUrl,
} from '@scalelink/validation';
type Schema = Record<string, unknown>;
export function describe(schema: z.ZodTypeAny, depth = 0): Schema {
  if (depth > 7) return { type: 'object', description: 'Nested condition group; maximum four levels.' };
  if (schema instanceof z.ZodEffects) return describe(schema.innerType(), depth + 1);
  if (schema instanceof z.ZodDefault)
    return { ...describe(schema.removeDefault(), depth + 1), default: schema._def.defaultValue() };
  if (schema instanceof z.ZodOptional) return describe(schema.unwrap(), depth + 1);
  if (schema instanceof z.ZodNullable) return { ...describe(schema.unwrap(), depth + 1), nullable: true };
  if (schema instanceof z.ZodLazy) return describe(schema.schema, depth + 1);
  if (schema instanceof z.ZodString) {
    const result: Schema = { type: 'string' };
    for (const check of schema._def.checks) {
      if (check.kind === 'min') result.minLength = check.value;
      if (check.kind === 'max') result.maxLength = check.value;
      if (check.kind === 'email') result.format = 'email';
      if (check.kind === 'url') result.format = 'uri';
      if (check.kind === 'datetime') result.format = 'date-time';
      if (check.kind === 'regex') result.pattern = check.regex.source;
    }
    return result;
  }
  if (schema instanceof z.ZodNumber) {
    const result: Schema = { type: schema.isInt ? 'integer' : 'number' };
    for (const check of schema._def.checks) {
      if (check.kind === 'min') result.minimum = check.value;
      if (check.kind === 'max') result.maximum = check.value;
    }
    return result;
  }
  if (schema instanceof z.ZodBoolean) return { type: 'boolean' };
  if (schema instanceof z.ZodEnum) return { type: 'string', enum: schema.options };
  if (schema instanceof z.ZodLiteral) return { type: typeof schema.value, enum: [schema.value] };
  if (schema instanceof z.ZodArray)
    return {
      type: 'array',
      items: describe(schema.element, depth + 1),
      ...(schema._def.minLength ? { minItems: schema._def.minLength.value } : {}),
      ...(schema._def.maxLength ? { maxItems: schema._def.maxLength.value } : {}),
    };
  if (schema instanceof z.ZodUnion)
    return { anyOf: schema.options.map((child: z.ZodTypeAny) => describe(child, depth + 1)) };
  if (schema instanceof z.ZodRecord)
    return { type: 'object', additionalProperties: describe(schema.valueSchema, depth + 1) };
  if (schema instanceof z.ZodObject) {
    const properties: Schema = {};
    const required: string[] = [];
    for (const [name, child] of Object.entries(schema.shape) as [string, z.ZodTypeAny][]) {
      properties[name] = describe(child, depth + 1);
      if (!child.isOptional()) required.push(name);
    }
    return { type: 'object', properties, ...(required.length ? { required } : {}) };
  }
  return {};
}
export function enhanceOpenApi(base: Record<string, unknown>) {
  const paths = base.paths as Record<string, Record<string, { requestBody?: unknown }>>;
  const definitions: Record<string, z.ZodTypeAny> = {
    ...controllerBodySchemas,
    'post /auth/register': registration,
    'post /auth/login': login,
    'post /auth/forgot-password': z.object({ email }),
    'post /auth/reset-password': z.object({ token: z.string(), password }),
    'post /auth/verify-email': z.object({ token: z.string() }),
    'post /links': linkInput,
    'patch /links/{id}': linkInput.partial().omit({ code: true, domainId: true }),
    'post /links/bulk': z.object({
      ids: z.array(z.string()).min(1).max(100),
      changes: linkInput.partial().omit({ code: true, domainId: true }),
    }),
    'post /links/import': z.object({ csv: z.string().max(1000000) }),
    'post /workspaces': workspaceInput,
    'patch /workspaces/current': workspaceInput.partial(),
    'post /workspaces/current/invitations': z.object({ email, role: z.enum(['ADMIN', 'EDITOR', 'VIEWER']) }),
    'post /workspaces/invitations/respond': z.object({ token: z.string(), accept: z.boolean() }),
    'post /workspaces/current/transfer': z.object({ userId: z.string() }),
    'post /campaigns': campaignInput,
    'patch /campaigns/{id}': campaignInput.partial(),
    'post /links/{id}/experiments': experimentInput,
    'patch /experiments/{id}': z.object({
      status: z.enum(['RUNNING', 'PAUSED', 'STOPPED', 'SCHEDULED']),
      winnerId: z.string().optional(),
    }),
    'put /links/{id}/rules': z.object({ rules: z.array(rule).max(30) }),
    'post /qr-codes': z.object({
      linkId: z.string(),
      title: z.string().min(1).max(200),
      description: z.string().optional(),
      configuration: qrConfig,
    }),
    'post /qr-codes/bulk': z.object({
      linkIds: z.array(z.string()).min(1).max(100),
      configuration: qrConfig,
    }),
    'post /conversions': z.object({
      linkId: z.string(),
      eventKey: z.string().min(1).max(200),
      goal: z.string().min(1).max(100),
      value: z.number().min(0).optional(),
      clickEventId: z.string().optional(),
    }),
    'post /approvals/{id}/decision': z.object({
      decision: z.enum(['APPROVED', 'REJECTED', 'CHANGES_REQUESTED']),
      comment: z.string().min(1).max(2000),
    }),
    'post /abuse': z.object({
      url: httpUrl,
      reason: z.enum(['phishing', 'malware', 'spam', 'other']),
      details: z.string().min(10).max(3000),
      reporterEmail: email.optional(),
    }),
    'post /api-keys': z.object({
      name: z.string().min(1).max(100),
      description: z.string().optional(),
      scopes: z.array(z.enum(['read', 'write', 'conversions'])).min(1),
      expiresAt: z.string().datetime().nullable().optional(),
      dailyQuota: z.number().int().min(1).max(1000000).default(10000),
      rateLimit: z.number().int().min(1).max(1000).default(120),
    }),
    'post /webhooks': z.object({
      name: z.string().min(1).max(100),
      url: httpUrl,
      events: z.array(z.string()).min(1),
      enabled: z.boolean().default(true),
    }),
    'post /reports': z.object({ name: z.string().min(1).max(100), filters: z.record(z.string()) }),
    'post /reports/{id}/schedules': z.object({
      recipient: email,
      intervalDays: z.number().int().min(1).max(90),
    }),
    'post /auth/2fa/setup': z.object({ password: z.string() }),
    'post /auth/2fa/enable': z.object({ code: z.string() }),
    'post /auth/2fa/disable': z.object({ password: z.string(), code: z.string() }),
    'post /account/password': z.object({
      currentPassword: z.string(),
      password,
      code: z.string().optional(),
    }),
    'post /account/email': z.object({ email, password: z.string() }),
  };
  for (const [key, schema] of Object.entries(definitions)) {
    const [method, path] = key.split(' ');
    const operation = paths[path]?.[method];
    if (operation)
      operation.requestBody = {
        required: true,
        content: { 'application/json': { schema: describe(schema) } },
      };
  }
  return base;
}
