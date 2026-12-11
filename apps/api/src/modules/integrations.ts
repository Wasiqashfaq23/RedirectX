import { countryDatabase } from '../services/geography.js';
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { resolveTxt, resolveCname } from 'node:dns/promises';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { httpUrl, pagination } from '@scalelink/validation';
import { webhookEvents } from '@scalelink/shared';
import {
  authenticate,
  verified,
  workspace,
  requireRole,
  sessionOnly,
  rateLimit,
} from '../middleware/auth.js';
import { asyncRoute, AppError, token, hash, encrypt } from '../lib/core.js';
import { streamExport } from '../services/export.js';
import { audit, emit, notifyWorkspace } from '../services/events.js';
import { ownedLink, assertPublicHost, moderationChange } from '../services/links.js';
import { jobs } from '../lib/redis.js';
import { env } from '../config/env.js';
export const integrations = Router();
integrations.use(authenticate, verified, workspace);
integrations.get(
  '/domains',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.customDomain.findMany({
        where: { OR: [{ workspaceId: req.workspaceId }, { platform: true }] },
        include: {
          verifications: { orderBy: { createdAt: 'desc' }, take: 5 },
          _count: { select: { links: true } },
        },
      }),
    });
  }),
);
integrations.post(
  '/domains',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        hostname: z
          .string()
          .toLowerCase()
          .regex(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
        verificationMethod: z.enum(['TXT', 'CNAME']).default('TXT'),
      })
      .parse(req.body);
    const domain = await db.customDomain.create({
      data: { ...data, workspaceId: req.workspaceId, verificationToken: randomBytes(24).toString('hex') },
    });
    await audit(req, 'domain.created', 'domain', domain.id, undefined, data);
    res.status(201).json({ data: domain });
  }),
);
integrations.post(
  '/domains/:id/verify',
  requireRole('ADMIN'),
  rateLimit('domain-verification', 20, 600),
  asyncRoute(async (req, res) => {
    const domain = await db.customDomain.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!domain) throw new AppError(404, 'NOT_FOUND', 'Domain not found');
    let success = false;
    let detail = '';
    try {
      if (domain.verificationMethod === 'TXT') {
        const records = await resolveTxt(`_scalelink.${domain.hostname}`);
        success = records.some((r) => r.join('') === `scalelink-verification=${domain.verificationToken}`);
      } else {
        const records = await resolveCname(domain.hostname);
        success = records.some(
          (r) =>
            r.replace(/\.$/, '').toLowerCase() ===
            `${domain.verificationToken.toLowerCase()}.verify.${env.PLATFORM_DOMAIN}`,
        );
      }
      detail = success
        ? 'Ownership verified. Routing and TLS must be configured by the hosting administrator.'
        : 'Expected DNS record not found.';
    } catch {
      detail = 'DNS lookup failed or record has not propagated.';
    }
    await db.$transaction([
      db.domainVerification.create({ data: { domainId: domain.id, success, detail } }),
      db.customDomain.update({ where: { id: domain.id }, data: { verifiedAt: success ? new Date() : null } }),
    ]);
    await audit(req, 'domain.verified', 'domain', domain.id, undefined, { success, detail });
    res.json({ data: { success, detail } });
  }),
);
integrations.patch(
  '/domains/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        fallbackUrl: httpUrl.nullable().optional(),
        errorMessage: z.string().max(300).nullable().optional(),
      })
      .parse(req.body);
    await db.customDomain.updateMany({ where: { id: req.params.id, workspaceId: req.workspaceId }, data });
    await audit(req, 'domain.updated', 'domain', req.params.id, undefined, data);
    res.json({ data: { updated: true } });
  }),
);
integrations.delete(
  '/domains/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const domain = await db.customDomain.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!domain) throw new AppError(404, 'NOT_FOUND', 'Domain not found');
    if (await db.link.count({ where: { domainId: domain.id } }))
      throw new AppError(409, 'DOMAIN_IN_USE', 'Remove associated links before deleting this domain');
    await db.$transaction([
      db.workspaceSettings.updateMany({
        where: { workspaceId: req.workspaceId, defaultDomainId: domain.id },
        data: { defaultDomainId: null },
      }),
      db.customDomain.delete({ where: { id: domain.id } }),
    ]);
    await audit(req, 'domain.deleted', 'domain', domain.id);
    res.json({ data: { deleted: true } });
  }),
);
integrations.get(
  '/health',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.link.findMany({
        where: { workspaceId: req.workspaceId, status: { not: 'DELETED' } },
        select: {
          id: true,
          title: true,
          code: true,
          destination: true,
          healthStatus: true,
          healthCheck: true,
          healthResults: { orderBy: { checkedAt: 'desc' }, take: 5 },
        },
        orderBy: { updatedAt: 'desc' },
        take: 200,
      }),
    });
  }),
);
integrations.get(
  '/links/:id/health-history',
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    const { page, limit } = pagination.parse(req.query);
    const where = { linkId: req.params.id };
    const [data, total] = await Promise.all([
      db.healthCheckResult.findMany({
        where,
        orderBy: { checkedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.healthCheckResult.count({ where }),
    ]);
    res.json({ data, meta: { page, limit, total } });
  }),
);
integrations.put(
  '/links/:id/monitoring',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    const data = z
      .object({ enabled: z.boolean(), intervalMinutes: z.number().int().min(15).max(10080) })
      .parse(req.body);
    const check = await db.healthCheck.upsert({
      where: { linkId: req.params.id },
      create: { linkId: req.params.id, ...data },
      update: { ...data, nextCheckAt: new Date() },
    });
    if (!data.enabled)
      await db.link.update({
        where: { id: req.params.id },
        data: { healthStatus: 'DISABLED', version: { increment: 1 } },
      });
    res.json({ data: check });
  }),
);
integrations.post(
  '/links/:id/check',
  requireRole('EDITOR'),
  rateLimit('manual-health', 20, 60),
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    await jobs.add(
      'health',
      { linkId: req.params.id },
      { jobId: `health-${req.params.id}-${Math.floor(Date.now() / 60000)}` },
    );
    res.status(202).json({ data: { queued: true } });
  }),
);
integrations.get(
  '/security',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const [alerts, quarantined, reports, moderation] = await Promise.all([
      db.securityEvent.findMany({
        where: {
          OR: [
            { workspaceId: req.workspaceId },
            { userId: req.user?.id ?? '__no_user__', workspaceId: null },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      db.link.findMany({
        where: { workspaceId: req.workspaceId, status: 'QUARANTINED' },
        select: { id: true, title: true, code: true, destination: true },
      }),
      db.abuseReport.findMany({
        where: { link: { workspaceId: req.workspaceId } },
        include: { link: { select: { code: true, title: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      db.moderationAction.findMany({
        where: {
          linkId: {
            in: await db.link
              .findMany({ where: { workspaceId: req.workspaceId }, select: { id: true } })
              .then((l) => l.map((x) => x.id)),
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    res.json({
      data: {
        alerts,
        quarantined,
        reports,
        moderation,
        reputationMode: env.REPUTATION_MODE,
        geographyAvailable: !!countryDatabase || env.TRUST_GEO_HEADERS === 'true',
        geographySource: countryDatabase
          ? 'DB-IP Lite (country estimates; region unavailable)'
          : env.TRUST_GEO_HEADERS === 'true'
            ? 'Trusted ingress headers'
            : 'Unavailable',
      },
    });
  }),
);
integrations.post(
  '/security/links/:id/moderate',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        action: z.enum(['QUARANTINE', 'RESTORE']),
        reason: z.string().min(5).max(2000),
        abuseReportId: z.string().optional(),
      })
      .parse(req.body);
    const link = await ownedLink(req.workspaceId, req.params.id);
    if (
      data.abuseReportId &&
      !(await db.abuseReport.findFirst({ where: { id: data.abuseReportId, linkId: link.id } }))
    )
      throw new AppError(422, 'INVALID_REPORT', 'Abuse report is not associated with this link');
    await db.$transaction([
      db.link.update({
        where: { id: link.id },
        data: moderationChange(link, data.action),
      }),
      db.moderationAction.create({ data: { ...data, linkId: link.id, actorId: req.user.id } }),
      ...(data.abuseReportId
        ? [db.abuseReport.update({ where: { id: data.abuseReportId }, data: { status: 'RESOLVED' } })]
        : []),
    ]);
    await audit(req, 'link.moderated', 'link', link.id, { status: link.status }, data);
    if (data.action === 'QUARANTINE') {
      await emit(req.workspaceId, 'link.quarantined', { id: link.id, reason: data.reason });
      await notifyWorkspace(req.workspaceId, 'security', 'Link quarantined', data.reason);
    }
    res.json({ data: { updated: true } });
  }),
);
integrations.get(
  '/api-keys',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.apiKey.findMany({
        where: { workspaceId: req.workspaceId },
        select: {
          id: true,
          name: true,
          description: true,
          prefix: true,
          scopes: true,
          expiresAt: true,
          revokedAt: true,
          lastUsedAt: true,
          dailyQuota: true,
          rateLimit: true,
          createdAt: true,
          usage: { orderBy: { day: 'desc' }, take: 30 },
        },
      }),
    });
  }),
);
integrations.post(
  '/api-keys',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        name: z.string().min(1).max(100),
        description: z.string().max(500).default(''),
        scopes: z.array(z.enum(['read', 'write', 'conversions'])).min(1),
        expiresAt: z.string().datetime().nullable().optional(),
        dailyQuota: z.number().int().min(1).max(1000000).default(10000),
        rateLimit: z.number().int().min(1).max(1000).default(120),
      })
      .parse(req.body);
    const raw = `sl_${token()}`;
    const key = await db.apiKey.create({
      data: {
        ...data,
        workspaceId: req.workspaceId,
        createdBy: req.user.id,
        keyHash: hash(raw),
        prefix: raw.slice(0, 10),
      },
    });
    await audit(req, 'api_key.created', 'apiKey', key.id, undefined, { name: key.name, scopes: key.scopes });
    res.status(201).json({ data: { id: key.id, secret: raw } });
  }),
);
integrations.patch(
  '/api-keys/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional(),
        scopes: z
          .array(z.enum(['read', 'write', 'conversions']))
          .min(1)
          .optional(),
        expiresAt: z.string().datetime().nullable().optional(),
        dailyQuota: z.number().int().min(1).max(1000000).optional(),
        rateLimit: z.number().int().min(1).max(1000).optional(),
      })
      .parse(req.body);
    const changed = await db.apiKey.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId, revokedAt: null },
      data,
    });
    if (!changed.count) throw new AppError(404, 'NOT_FOUND', 'Active API key not found');
    await audit(req, 'api_key.updated', 'apiKey', req.params.id, undefined, data);
    res.json({ data: { updated: true } });
  }),
);
integrations.post(
  '/api-keys/:id/rotate',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const raw = `sl_${token()}`;
    const count = await db.apiKey.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId, revokedAt: null },
      data: { keyHash: hash(raw), prefix: raw.slice(0, 10) },
    });
    if (!count.count) throw new AppError(404, 'NOT_FOUND', 'Active key not found');
    await audit(req, 'api_key.rotated', 'apiKey', req.params.id);
    res.json({ data: { secret: raw } });
  }),
);
integrations.delete(
  '/api-keys/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.apiKey.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      data: { revokedAt: new Date() },
    });
    await audit(req, 'api_key.revoked', 'apiKey', req.params.id);
    res.json({ data: { revoked: true } });
  }),
);
integrations.get(
  '/webhooks',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.webhook.findMany({
        where: { workspaceId: req.workspaceId },
        select: {
          id: true,
          name: true,
          url: true,
          events: true,
          enabled: true,
          deliveries: { orderBy: { createdAt: 'desc' }, take: 20 },
        },
      }),
    });
  }),
);
const webhookInput = z.object({
  name: z.string().min(1).max(100),
  url: httpUrl,
  events: z.array(z.enum(webhookEvents)).min(1),
  enabled: z.boolean().default(true),
});
integrations.post(
  '/webhooks',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = webhookInput.parse(req.body);
    assertPublicHost(data.url);
    const secret = token();
    const webhook = await db.webhook.create({
      data: { ...data, workspaceId: req.workspaceId, encryptedSecret: encrypt(secret) },
    });
    await audit(req, 'webhook.created', 'webhook', webhook.id, undefined, data);
    res.status(201).json({ data: { id: webhook.id, secret } });
  }),
);
integrations.patch(
  '/webhooks/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = webhookInput.partial().parse(req.body);
    if (data.url) assertPublicHost(data.url);
    await db.webhook.updateMany({ where: { id: req.params.id, workspaceId: req.workspaceId }, data });
    await audit(req, 'webhook.updated', 'webhook', req.params.id, undefined, data);
    res.json({ data: { updated: true } });
  }),
);
integrations.delete(
  '/webhooks/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.webhook.deleteMany({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    await audit(req, 'webhook.deleted', 'webhook', req.params.id);
    res.json({ data: { deleted: true } });
  }),
);
integrations.post(
  '/webhooks/:id/rotate',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const secret = token();
    const count = await db.webhook.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      data: { encryptedSecret: encrypt(secret) },
    });
    if (!count.count) throw new AppError(404, 'NOT_FOUND', 'Webhook not found');
    await audit(req, 'webhook.rotated', 'webhook', req.params.id);
    res.json({ data: { secret } });
  }),
);
integrations.post(
  '/webhooks/:id/test',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const webhook = await db.webhook.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!webhook) throw new AppError(404, 'NOT_FOUND', 'Webhook not found');
    if (!webhook.enabled)
      throw new AppError(409, 'WEBHOOK_DISABLED', 'Enable this subscription before sending a test');
    const id = token(16);
    const delivery = await db.webhookDelivery.create({
      data: {
        webhookId: webhook.id,
        eventId: id,
        event: 'test',
        payload: {
          id,
          event: 'test',
          createdAt: new Date().toISOString(),
          data: { message: 'ScaleLink webhook test' },
        },
      },
    });
    await jobs.add('webhook', { id: delivery.id });
    res.status(202).json({ data: { queued: true } });
  }),
);
integrations.post(
  '/webhook-deliveries/:id/retry',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const delivery = await db.webhookDelivery.findFirst({
      where: { id: req.params.id, webhook: { workspaceId: req.workspaceId } },
    });
    if (!delivery || delivery.status === 'DELIVERED')
      throw new AppError(409, 'INVALID_DELIVERY', 'Only unsuccessful deliveries can be retried');
    await db.webhookDelivery.update({ where: { id: delivery.id }, data: { status: 'PENDING', attempts: 0 } });
    await jobs.add('webhook', { id: delivery.id });
    res.status(202).json({ data: { queued: true } });
  }),
);
integrations.get(
  '/audit-logs',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    const where = {
      workspaceId: req.workspaceId,
      ...(search
        ? {
            OR: [
              { action: { contains: search } },
              { resourceId: { contains: search } },
              { actorId: { contains: search } },
            ],
          }
        : {}),
    };
    if (req.query.format === 'csv' || req.query.format === 'json') {
      const format = req.query.format;
      await streamExport(res, `audit.${format}`, format, (cursor) =>
        db.auditLog.findMany({
          where,
          orderBy: { id: 'asc' },
          take: 1000,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        }),
      );
      return;
    }
    const [data, total] = await Promise.all([
      db.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip: (page - 1) * limit }),
      db.auditLog.count({ where }),
    ]);
    res.json({ data, meta: { page, limit, total } });
  }),
);
export const notifications = Router();
notifications.use(authenticate, sessionOnly);
notifications.get(
  '/',
  asyncRoute(async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const where = { userId: req.user.id, dismissedAt: null, ...(category ? { category } : {}) };
    const [data, unread, total] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.notification.count({ where: { userId: req.user.id, dismissedAt: null, readAt: null } }),
      db.notification.count({ where }),
    ]);
    res.json({ data, meta: { unread, total, page, limit } });
  }),
);
notifications.post(
  '/read-all',
  asyncRoute(async (req, res) => {
    await db.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ data: { updated: true } });
  }),
);
notifications.patch(
  '/:id',
  asyncRoute(async (req, res) => {
    const data = z.object({ read: z.boolean().optional(), dismiss: z.boolean().optional() }).parse(req.body);
    await db.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: {
        ...(data.read !== undefined ? { readAt: data.read ? new Date() : null } : {}),
        ...(data.dismiss ? { dismissedAt: new Date() } : {}),
      },
    });
    res.json({ data: { updated: true } });
  }),
);
export const abuse = Router();
abuse.post(
  '/',
  rateLimit('abuse', 5, 3600),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        url: httpUrl,
        reason: z.enum(['phishing', 'malware', 'spam', 'other']),
        details: z.string().min(10).max(3000),
        reporterEmail: z.string().email().optional(),
      })
      .parse(req.body);
    const url = new URL(data.url);
    const link = await db.link.findFirst({
      where: { domain: { hostname: url.hostname }, code: url.pathname.slice(1) },
    });
    if (!link) throw new AppError(404, 'NOT_FOUND', 'Short link not found');
    const report = await db.abuseReport.create({
      data: {
        linkId: link.id,
        reason: data.reason,
        details: data.details,
        reporterEmail: data.reporterEmail,
      },
    });
    await emit(link.workspaceId, 'abuse.received', { id: report.id, linkId: link.id });
    await notifyWorkspace(link.workspaceId, 'security', 'Abuse report received', data.reason);
    res.status(201).json({ data: { received: true } });
  }),
);
