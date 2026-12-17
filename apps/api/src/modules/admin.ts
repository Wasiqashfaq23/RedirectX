import { Router } from 'express';
import { moderationChange } from '../services/links.js';
import { z } from 'zod';
import { db, Prisma } from '@scalelink/database';
import { pagination } from '@scalelink/validation';
import { authenticate, platformAdmin } from '../middleware/auth.js';
import { emit, notifyWorkspace } from '../services/events.js';
import { jobs } from '../lib/redis.js';
import { asyncRoute, AppError } from '../lib/core.js';
export const admin = Router();
admin.use(authenticate, platformAdmin);
admin.get(
  '/overview',
  asyncRoute(async (_req, res) => {
    const [users, workspaces, links, clicks, abuse, quarantined] = await Promise.all([
      db.user.count(),
      db.workspace.count(),
      db.link.count(),
      db.clickEvent.count({ where: { success: true } }),
      db.abuseReport.count({ where: { status: 'OPEN' } }),
      db.link.count({ where: { status: 'QUARANTINED' } }),
    ]);
    res.json({ data: { users, workspaces, links, clicks, abuse, quarantined } });
  }),
);
admin.get(
  '/users',
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};
    const [data, total] = await Promise.all([
      db.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          platformAdmin: true,
          suspendedAt: true,
          suspensionReason: true,
          createdAt: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.user.count({ where }),
    ]);
    res.json({ data, meta: { page, limit, total } });
  }),
);
admin.patch(
  '/users/:id',
  asyncRoute(async (req, res) => {
    const data = z.object({ suspended: z.boolean(), reason: z.string().min(5).max(2000) }).parse(req.body);
    const target = await db.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw new AppError(404, 'NOT_FOUND', 'User not found');
    if (target.platformAdmin)
      throw new AppError(
        403,
        'ADMIN_PROTECTED',
        'Platform administrators must be managed through secure provisioning',
      );
    await db.$transaction([
      db.user.update({
        where: { id: target.id },
        data: { suspendedAt: data.suspended ? new Date() : null, suspensionReason: data.reason },
      }),
      db.session.deleteMany({ where: { userId: target.id } }),
      ...(data.suspended
        ? [
            db.apiKey.updateMany({
              where: { createdBy: target.id, revokedAt: null },
              data: { revokedAt: new Date() },
            }),
          ]
        : []),
      db.securityEvent.create({
        data: {
          userId: target.id,
          type: data.suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
          detail: `Actor ${req.user.id}: ${data.reason}`,
        },
      }),
    ]);
    res.json({ data: { updated: true } });
  }),
);
admin.get(
  '/workspaces',
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    res.json({
      data: await db.workspace.findMany({
        where: { name: { contains: search, mode: 'insensitive' } },
        include: { _count: { select: { members: true, links: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
admin.patch(
  '/workspaces/:id',
  asyncRoute(async (req, res) => {
    const data = z.object({ suspended: z.boolean(), reason: z.string().min(5).max(2000) }).parse(req.body);
    await db.$transaction([
      db.workspace.update({
        where: { id: req.params.id },
        data: { suspendedAt: data.suspended ? new Date() : null, suspensionReason: data.reason },
      }),
      db.securityEvent.create({
        data: {
          workspaceId: req.params.id,
          userId: req.user.id,
          type: 'WORKSPACE_SUSPENSION_CHANGED',
          detail: data.reason,
        },
      }),
    ]);
    res.json({ data: { updated: true } });
  }),
);
admin.get(
  '/links',
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    res.json({
      data: await db.link.findMany({
        where: { OR: [{ destination: { contains: search } }, { code: { contains: search } }] },
        select: { id: true, workspaceId: true, title: true, code: true, destination: true, status: true },
        take: limit,
        skip: (page - 1) * limit,
      }),
    });
  }),
);
admin.post(
  '/links/:id/moderate',
  asyncRoute(async (req, res) => {
    const data = z
      .object({ action: z.enum(['QUARANTINE', 'RESTORE']), reason: z.string().min(5).max(2000) })
      .parse(req.body);
    const link = await db.link.findUnique({ where: { id: req.params.id } });
    if (!link) throw new AppError(404, 'NOT_FOUND', 'Link not found');
    await db.$transaction([
      db.link.update({
        where: { id: link.id },
        data: moderationChange(link, data.action),
      }),
      db.moderationAction.create({ data: { ...data, linkId: link.id, actorId: req.user.id } }),
      db.auditLog.create({
        data: {
          workspaceId: link.workspaceId,
          actorId: req.user.id,
          action: 'platform.moderation',
          resourceType: 'link',
          resourceId: link.id,
          before: { status: link.status },
          after: data,
        },
      }),
    ]);
    if (data.action === 'QUARANTINE') {
      await emit(link.workspaceId, 'link.quarantined', { id: link.id, reason: data.reason });
      await notifyWorkspace(link.workspaceId, 'security', 'Link quarantined by platform review', data.reason);
    }
    res.json({ data: { updated: true } });
  }),
);
admin.get(
  '/abuse',
  asyncRoute(async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    res.json({
      data: await db.abuseReport.findMany({
        include: { link: { select: { id: true, code: true, destination: true, workspaceId: true } } },
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
admin.patch(
  '/abuse/:id',
  asyncRoute(async (req, res) => {
    const { status } = z.object({ status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']) }).parse(req.body);
    res.json({ data: await db.abuseReport.update({ where: { id: req.params.id }, data: { status } }) });
  }),
);
admin.get(
  '/blocked-domains',
  asyncRoute(async (_req, res) => {
    res.json({ data: await db.blockedDomain.findMany({ orderBy: { createdAt: 'desc' } }) });
  }),
);
admin.post(
  '/blocked-domains',
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        hostname: z
          .string()
          .toLowerCase()
          .regex(/^[a-z0-9.-]+$/),
        reason: z.string().min(5).max(2000),
      })
      .parse(req.body);
    const blocked = await db.blockedDomain.create({ data });
    await db.securityEvent.create({
      data: { userId: req.user.id, type: 'DOMAIN_BLOCKED', detail: `${data.hostname}: ${data.reason}` },
    });
    res.status(201).json({ data: blocked });
  }),
);
admin.delete(
  '/blocked-domains/:id',
  asyncRoute(async (req, res) => {
    await db.blockedDomain.delete({ where: { id: req.params.id } });
    await db.securityEvent.create({
      data: { userId: req.user.id, type: 'DOMAIN_UNBLOCKED', detail: req.params.id },
    });
    res.json({ data: { deleted: true } });
  }),
);
admin.get(
  '/domains',
  asyncRoute(async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    res.json({
      data: await db.customDomain.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
admin.get(
  '/security-events',
  asyncRoute(async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    res.json({
      data: await db.securityEvent.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
admin.get(
  '/audit-logs',
  asyncRoute(async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    res.json({
      data: await db.auditLog.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
admin.get(
  '/settings',
  asyncRoute(async (_req, res) => {
    res.json({
      data: await db.platformSettings.upsert({ where: { id: 'platform' }, create: {}, update: {} }),
    });
  }),
);
admin.patch(
  '/settings',
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        registrationEnabled: z.boolean().optional(),
        authRateLimit: z.number().int().min(1).max(1000).optional(),
        creationRateLimit: z.number().int().min(1).max(10000).optional(),
        apiRateLimit: z.number().int().min(1).max(10000).optional(),
      })
      .parse(req.body);
    res.json({
      data: await db.platformSettings.upsert({ where: { id: 'platform' }, create: data, update: data }),
    });
    await db.securityEvent.create({
      data: { userId: req.user.id, type: 'PLATFORM_POLICY_CHANGED', detail: JSON.stringify(data) },
    });
  }),
);

admin.get(
  '/jobs',
  asyncRoute(async (_req, res) => {
    const failed = await jobs.getFailed(0, 99);
    res.json({
      data: failed.map((j) => ({
        id: j.id,
        name: j.name,
        attempts: j.attemptsMade,
        failedReason: j.failedReason,
        finishedOn: j.finishedOn,
      })),
    });
  }),
);
admin.post(
  '/jobs/:id/retry',
  asyncRoute(async (req, res) => {
    const job = await jobs.getJob(req.params.id);
    if (!job || (await job.getState()) !== 'failed')
      throw new AppError(409, 'NOT_FAILED', 'Job is not in a failed state');
    if (job.name === 'webhook' && typeof job.data.id === 'string')
      await db.webhookDelivery.updateMany({
        where: { id: job.data.id, status: { not: 'DELIVERED' } },
        data: { status: 'PENDING', attempts: 0 },
      });
    await job.retry();
    await db.securityEvent.create({
      data: { userId: req.user.id, type: 'JOB_RETRIED', detail: `Job ${req.params.id}` },
    });
    res.json({ data: { queued: true } });
  }),
);
