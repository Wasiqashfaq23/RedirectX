import { Router } from 'express';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { campaignInput, qrConfig, pagination } from '@scalelink/validation';
import { authenticate, verified, workspace, requireRole } from '../middleware/auth.js';
import { asyncRoute, AppError } from '../lib/core.js';
import { ownedLink } from '../services/links.js';
import { audit, emit, notifyWorkspace } from '../services/events.js';
import { env } from '../config/env.js';
export const resources = Router();
resources.use(authenticate, verified, workspace);
resources.get(
  '/folders',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.folder.findMany({ where: { workspaceId: req.workspaceId }, orderBy: { name: 'asc' } }),
    });
  }),
);
resources.post(
  '/folders',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({ name: z.string().min(1).max(100), parentId: z.string().nullable().optional() })
      .parse(req.body);
    if (
      data.parentId &&
      !(await db.folder.findFirst({ where: { id: data.parentId, workspaceId: req.workspaceId } }))
    )
      throw new AppError(422, 'INVALID_PARENT', 'Parent folder not found');
    res
      .status(201)
      .json({ data: await db.folder.create({ data: { ...data, workspaceId: req.workspaceId } }) });
  }),
);
resources.patch(
  '/folders/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({ name: z.string().min(1).max(100).optional(), parentId: z.string().nullable().optional() })
      .parse(req.body);
    await db.$transaction(
      async (tx) => {
        const folder = await tx.folder.findFirst({
          where: { id: req.params.id, workspaceId: req.workspaceId },
        });
        if (!folder) throw new AppError(404, 'NOT_FOUND', 'Folder not found');
        let parent = data.parentId;
        const seen = new Set([folder.id]);
        while (parent) {
          if (seen.has(parent)) throw new AppError(422, 'FOLDER_CYCLE', 'A folder cannot contain itself');
          seen.add(parent);
          const node = await tx.folder.findFirst({ where: { id: parent, workspaceId: req.workspaceId } });
          if (!node) throw new AppError(422, 'INVALID_PARENT', 'Parent folder not found');
          parent = node.parentId;
        }
        await tx.folder.update({ where: { id: folder.id }, data });
      },
      { isolationLevel: 'Serializable' },
    );
    res.json({ data: { updated: true } });
  }),
);
resources.delete(
  '/folders/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    if (await db.folder.count({ where: { parentId: req.params.id, workspaceId: req.workspaceId } }))
      throw new AppError(409, 'HAS_CHILDREN', 'Move or delete child folders first');
    await db.folder.deleteMany({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    res.json({ data: { deleted: true } });
  }),
);
resources.get(
  '/tags',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.tag.findMany({ where: { workspaceId: req.workspaceId }, orderBy: { name: 'asc' } }),
    });
  }),
);
resources.post(
  '/tags',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({ name: z.string().min(1).max(50), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) })
      .parse(req.body);
    res.status(201).json({ data: await db.tag.create({ data: { ...data, workspaceId: req.workspaceId } }) });
  }),
);
resources.patch(
  '/tags/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        name: z.string().min(1).max(50).optional(),
        color: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
      })
      .parse(req.body);
    const changed = await db.tag.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      data,
    });
    if (!changed.count) throw new AppError(404, 'NOT_FOUND', 'Tag not found');
    res.json({ data: { updated: true } });
  }),
);
resources.delete(
  '/tags/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    await db.tag.deleteMany({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    res.json({ data: { deleted: true } });
  }),
);
resources.get(
  '/campaigns',
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    const where = {
      workspaceId: req.workspaceId,
      ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
    };
    const [data, total] = await Promise.all([
      db.campaign.findMany({
        where,
        include: { _count: { select: { links: true } }, goals: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.campaign.count({ where }),
    ]);
    res.json({ data, meta: { page, limit, total } });
  }),
);
resources.post(
  '/campaigns',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = campaignInput.parse(req.body);
    if (data.startsAt && data.endsAt && data.startsAt >= data.endsAt)
      throw new AppError(422, 'INVALID_DATES', 'Campaign end must follow start');
    if (data.status === 'ACTIVE' && data.startsAt && new Date(data.startsAt) > new Date())
      data.status = 'SCHEDULED';
    const campaign = await db.campaign.create({ data: { ...data, workspaceId: req.workspaceId } });
    await audit(req, 'campaign.created', 'campaign', campaign.id, undefined, data);
    if (campaign.status === 'ACTIVE') await emit(req.workspaceId, 'campaign.started', { id: campaign.id });
    res.status(201).json({ data: campaign });
  }),
);
resources.patch(
  '/campaigns/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = campaignInput.partial().parse(req.body);
    const before = await db.campaign.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!before) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    const starts = data.startsAt === undefined ? before.startsAt : data.startsAt;
    const ends = data.endsAt === undefined ? before.endsAt : data.endsAt;
    if (starts && ends && new Date(starts) >= new Date(ends))
      throw new AppError(422, 'INVALID_DATES', 'Campaign end must follow start');
    if (data.status === 'ACTIVE' && starts && new Date(starts) > new Date()) data.status = 'SCHEDULED';
    const updated = await db.campaign.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      data,
    });
    if (!updated.count) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    await audit(req, 'campaign.updated', 'campaign', req.params.id, undefined, data);
    if (data.status && before.status !== data.status) {
      if (data.status === 'ACTIVE') await emit(req.workspaceId, 'campaign.started', { id: before.id });
      if (data.status === 'COMPLETED') {
        await emit(req.workspaceId, 'campaign.ended', { id: before.id });
        await notifyWorkspace(req.workspaceId, 'campaigns', 'Campaign completed', before.name);
      }
    }
    res.json({ data: { updated: true } });
  }),
);
resources.post(
  '/campaigns/:id/duplicate',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const c = await db.campaign.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      include: { goals: true },
    });
    if (!c) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    res.status(201).json({
      data: await db.campaign.create({
        data: {
          workspaceId: req.workspaceId,
          name: `${c.name} (copy)`,
          description: c.description,
          objective: c.objective,
          tags: c.tags,
          goals: { create: c.goals.map((g) => ({ name: g.name, target: g.target })) },
        },
      }),
    });
  }),
);
resources.put(
  '/campaigns/:id/goals',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const goals = z
      .array(
        z.object({ name: z.string().min(1).max(100), target: z.number().int().min(1).nullable().optional() }),
      )
      .max(20)
      .parse(req.body.goals);
    const c = await db.campaign.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    if (!c) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    await db.campaign.update({ where: { id: c.id }, data: { goals: { deleteMany: {}, create: goals } } });
    res.json({ data: { updated: true } });
  }),
);
resources.put(
  '/campaigns/:id/links',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const { linkIds, replace } = z
      .object({ linkIds: z.array(z.string()).max(100), replace: z.boolean().default(false) })
      .parse(req.body);
    const campaign = await db.campaign.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!campaign) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    const ids = [...new Set(linkIds)];
    const selected = await db.link.findMany({ where: { id: { in: ids }, workspaceId: req.workspaceId } });
    if (selected.length !== ids.length)
      throw new AppError(404, 'NOT_FOUND', 'Every link must belong to this workspace');
    await db.$transaction(async (tx) => {
      const previous = replace
        ? await tx.link.findMany({
            where: { workspaceId: req.workspaceId, campaignId: campaign.id, id: { notIn: ids } },
          })
        : [];
      await tx.link.updateMany({
        where: { id: { in: previous.map((l) => l.id) } },
        data: { campaignId: null, version: { increment: 1 } },
      });
      await tx.link.updateMany({
        where: { id: { in: ids }, workspaceId: req.workspaceId },
        data: { campaignId: campaign.id, version: { increment: 1 } },
      });
      await tx.linkRevision.createMany({
        data: [
          ...previous.map((l) => ({
            linkId: l.id,
            actorId: req.apiKeyId ?? req.user.id,
            before: { campaignId: l.campaignId },
            after: { campaignId: null },
          })),
          ...selected.map((l) => ({
            linkId: l.id,
            actorId: req.apiKeyId ?? req.user.id,
            before: { campaignId: l.campaignId },
            after: { campaignId: campaign.id },
          })),
        ],
      });
    });
    await audit(req, 'campaign.links_assigned', 'campaign', campaign.id, undefined, { linkIds: ids });
    res.json({ data: { assigned: ids.length } });
  }),
);
resources.get(
  '/campaigns/:id/goal-progress',
  asyncRoute(async (req, res) => {
    const campaign = await db.campaign.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      include: { goals: true },
    });
    if (!campaign) throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
    const counts = await db.conversionEvent.groupBy({
      by: ['goal'],
      where: { workspaceId: req.workspaceId, link: { campaignId: campaign.id } },
      _count: true,
    });
    res.json({
      data: campaign.goals.map((g) => ({
        ...g,
        conversions: counts.find((c) => c.goal === g.name)?._count ?? 0,
      })),
    });
  }),
);
resources.delete(
  '/campaigns/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.campaign.deleteMany({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    await audit(req, 'campaign.deleted', 'campaign', req.params.id);
    res.json({ data: { deleted: true } });
  }),
);
resources.get(
  '/qr-codes',
  asyncRoute(async (req, res) => {
    const items = await db.qRCode.findMany({
      where: {
        link: {
          workspaceId: req.workspaceId,
          ...(typeof req.query.campaignId === 'string' ? { campaignId: req.query.campaignId } : {}),
        },
      },
      include: { link: { include: { domain: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      data: items.map((q) => ({
        id: q.id,
        title: q.title,
        description: q.description,
        configuration: q.configuration,
        archived: q.archived,
        linkId: q.linkId,
        createdAt: q.createdAt,
        payload: `${q.link.domain.platform ? env.SHORT_BASE_URL : `https://${q.link.domain.hostname}`}/${q.link.code}?qr=${q.id}`,
      })),
    });
  }),
);
resources.post(
  '/qr-codes',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        linkId: z.string(),
        title: z.string().min(1).max(200),
        description: z.string().max(2000).default(''),
        configuration: qrConfig,
      })
      .parse(req.body);
    await ownedLink(req.workspaceId, data.linkId);
    res.status(201).json({ data: await db.qRCode.create({ data }) });
  }),
);
resources.post(
  '/qr-codes/bulk',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const input = z
      .object({ linkIds: z.array(z.string()).min(1).max(100), configuration: qrConfig })
      .parse(req.body);
    const ids = [...new Set(input.linkIds)];
    const links = await db.link.findMany({ where: { workspaceId: req.workspaceId, id: { in: ids } } });
    if (links.length !== ids.length)
      throw new AppError(404, 'NOT_FOUND', 'Every link must belong to this workspace');
    const created = await db.$transaction(
      links.map((link) =>
        db.qRCode.create({
          data: { linkId: link.id, title: link.title || link.code, configuration: input.configuration },
        }),
      ),
    );
    res.status(201).json({ data: created });
  }),
);
resources.patch(
  '/qr-codes/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        configuration: qrConfig.optional(),
        archived: z.boolean().optional(),
      })
      .parse(req.body);
    const changed = await db.qRCode.updateMany({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
      data,
    });
    if (!changed.count) throw new AppError(404, 'NOT_FOUND', 'QR code not found');
    res.json({ data: { updated: true } });
  }),
);
resources.post(
  '/qr-codes/:id/duplicate',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const q = await db.qRCode.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
    });
    if (!q) throw new AppError(404, 'NOT_FOUND', 'QR code not found');
    res.status(201).json({
      data: await db.qRCode.create({
        data: {
          linkId: q.linkId,
          title: `${q.title} (copy)`,
          description: q.description,
          configuration: q.configuration!,
        },
      }),
    });
  }),
);
resources.delete(
  '/qr-codes/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    await db.qRCode.deleteMany({ where: { id: req.params.id, link: { workspaceId: req.workspaceId } } });
    res.json({ data: { deleted: true } });
  }),
);
