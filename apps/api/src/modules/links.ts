import { Router } from 'express';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import { db, Prisma } from '@scalelink/database';
import { pagination, linkInput } from '@scalelink/validation';
import { statuses } from '@scalelink/shared';
import { authenticate, verified, workspace, requireRole } from '../middleware/auth.js';
import { asyncRoute, AppError } from '../lib/core.js';
import { createLink, updateLink, ownedLink, exposeLink, linkInclude } from '../services/links.js';
import { streamExport } from '../services/export.js';
import { audit } from '../services/events.js';
export const links = Router();
links.use(authenticate, verified, workspace);
links.get(
  '/',
  asyncRoute(async (req, res) => {
    const { page, limit, search } = pagination.parse(req.query);
    const filters = z
      .object({
        status: z.enum(statuses).optional(),
        folderId: z.string().optional(),
        tagId: z.string().optional(),
        campaignId: z.string().optional(),
        domainId: z.string().optional(),
        sort: z
          .enum(['createdAt', 'updatedAt', 'title', 'clickCount', 'lastAccessedAt'])
          .default('createdAt'),
        direction: z.enum(['asc', 'desc']).default('desc'),
        favorite: z.enum(['true', 'false']).optional(),
        broken: z.enum(['true', 'false']).optional(),
      })
      .parse(req.query);
    const where: Prisma.LinkWhereInput = {
      workspaceId: req.workspaceId,
      status: filters.status ?? { not: 'DELETED' },
      ...(filters.folderId ? { folderId: filters.folderId } : {}),
      ...(filters.campaignId ? { campaignId: filters.campaignId } : {}),
      ...(filters.domainId ? { domainId: filters.domainId } : {}),
      ...(filters.tagId ? { tags: { some: { tagId: filters.tagId } } } : {}),
      ...(filters.favorite === 'true' && !req.apiKeyId
        ? { favorites: { some: { userId: req.user.id } } }
        : {}),
      ...(filters.broken === 'true' ? { healthStatus: 'BROKEN' } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
              { destination: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    if (filters.status === 'EXPIRED') {
      delete where.status;
      where.AND = [
        { status: { in: ['ACTIVE', 'SCHEDULED', 'EXPIRED'] } },
        { OR: [{ expiresAt: { lte: new Date() } }, { status: 'EXPIRED' }] },
      ];
    }
    if (filters.status === 'SCHEDULED') {
      where.status = { in: ['ACTIVE', 'SCHEDULED'] };
      where.startsAt = { gt: new Date() };
      where.AND = [{ OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }];
    }
    if (filters.status === 'ACTIVE') {
      where.status = { in: ['ACTIVE', 'SCHEDULED'] };
      where.AND = [
        { OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] },
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      ];
    }
    if (filters.sort === 'lastAccessedAt' && !req.apiKeyId) {
      const recentWhere = { userId: req.user.id, link: where };
      const [recent, total] = await Promise.all([
        db.linkAccess.findMany({
          where: recentWhere,
          include: { link: { include: linkInclude } },
          orderBy: { accessedAt: filters.direction },
          skip: (page - 1) * limit,
          take: limit,
        }),
        db.linkAccess.count({ where: recentWhere }),
      ]);
      res.json({
        data: recent.map((r) => ({ ...exposeLink(r.link), lastAccessedAt: r.accessedAt })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
      return;
    }
    const [items, total] = await Promise.all([
      db.link.findMany({
        where,
        include: linkInclude,
        orderBy: [{ pinned: 'desc' }, { [filters.sort]: filters.direction }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.link.count({ where }),
    ]);
    res.json({ data: items.map(exposeLink), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  }),
);
links.post(
  '/',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    res.status(201).json({ data: await createLink(req, req.body) });
  }),
);
links.get(
  '/export',
  asyncRoute(async (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    await streamExport(res, `links.${format}`, format, async (cursor) =>
      (
        await db.link.findMany({
          where: { workspaceId: req.workspaceId },
          include: { domain: { select: { id: true, hostname: true, platform: true } } },
          orderBy: { id: 'asc' },
          take: 1000,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        })
      ).map(exposeLink),
    );
  }),
);
links.post(
  '/import',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const { csv: text } = z.object({ csv: z.string().max(1000000) }).parse(req.body);
    let rows: Record<string, string>[];
    try {
      rows = parse(text, { columns: true, skip_empty_lines: true, bom: true, trim: true }) as Record<
        string,
        string
      >[];
    } catch {
      throw new AppError(422, 'INVALID_CSV', 'CSV could not be parsed');
    }
    if (rows.length > 500) throw new AppError(422, 'TOO_MANY_ROWS', 'Import at most 500 links per file');
    const results = [];
    for (const [index, row] of rows.entries()) {
      try {
        const created = await createLink(req, {
          destination: row.destination,
          code: row.code || undefined,
          title: row.title ?? '',
          description: row.description ?? '',
          status: row.status?.toUpperCase() === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
        });
        results.push({ row: index + 2, id: created.id, success: true });
      } catch (error) {
        results.push({
          row: index + 2,
          success: false,
          error:
            error instanceof z.ZodError
              ? error.issues.map((i) => `${i.path.join('.') || 'row'}: ${i.message}`).join('; ')
              : error instanceof Error
                ? error.message
                : 'Creation failed',
        });
      }
    }
    res.status(207).json({ data: results });
  }),
);
links.post(
  '/bulk',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const input = z
      .object({
        ids: z.array(z.string()).min(1).max(100),
        changes: linkInput.partial().omit({ code: true, domainId: true }),
      })
      .parse(req.body);
    const ids = [...new Set(input.ids)];
    if ((await db.link.count({ where: { id: { in: ids }, workspaceId: req.workspaceId } })) !== ids.length)
      throw new AppError(404, 'NOT_FOUND', 'One or more links are not in this workspace');
    const results = [];
    for (const id of ids) {
      try {
        await updateLink(req, id, input.changes);
        results.push({ id, success: true });
      } catch (e) {
        results.push({ id, success: false, error: e instanceof Error ? e.message : 'Update failed' });
      }
    }
    res.status(207).json({ data: results });
  }),
);
links.get(
  '/:id',
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    if (!req.apiKeyId)
      await db.linkAccess.upsert({
        where: { userId_linkId: { userId: req.user.id, linkId: link.id } },
        create: { userId: req.user.id, linkId: link.id },
        update: { accessedAt: new Date() },
      });
    const favorite = req.apiKeyId
      ? false
      : !!(await db.favoriteLink.findUnique({
          where: { userId_linkId: { userId: req.user.id, linkId: link.id } },
        }));
    res.json({ data: { ...exposeLink(link), favorite } });
  }),
);
links.patch(
  '/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    res.json({ data: await updateLink(req, req.params.id, req.body) });
  }),
);
links.post(
  '/:id/duplicate',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    res.status(201).json({
      data: await createLink(
        req,
        {
          destination: link.destination,
          title: `${link.title} (copy)`,
          description: link.description,
          domainId: link.domainId,
          folderId: link.folderId,
          campaignId: link.campaignId,
          tags: link.tags.map((t) => t.tagId),
          status: 'DRAFT',
          fallbackUrl: link.fallbackUrl,
          preview: link.preview,
          conversionTracking: link.conversionTracking,
          utm: link.utm,
          startsAt: link.startsAt?.toISOString() ?? null,
          expiresAt: link.expiresAt?.toISOString() ?? null,
          maxClicks: link.maxClicks,
          oneTime: link.oneTime,
          allowedCountries: link.allowedCountries,
          blockedCountries: link.blockedCountries,
          ipAllowlist: link.ipAllowlist,
          ipBlocklist: link.ipBlocklist,
          useUnhealthyFallback: link.useUnhealthyFallback,
        },
        link.id,
      ),
    });
  }),
);
links.get(
  '/:id/history',
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    res.json({
      data: await db.linkRevision.findMany({
        where: { linkId: req.params.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    });
  }),
);
links.put(
  '/:id/favorite',
  asyncRoute(async (req, res) => {
    if (req.apiKeyId) throw new AppError(403, 'SESSION_REQUIRED', 'Favorites require a browser session');
    await ownedLink(req.workspaceId, req.params.id);
    const { favorite } = z.object({ favorite: z.boolean() }).parse(req.body);
    if (favorite)
      await db.favoriteLink.upsert({
        where: { userId_linkId: { userId: req.user.id, linkId: req.params.id } },
        create: { userId: req.user.id, linkId: req.params.id },
        update: {},
      });
    else await db.favoriteLink.deleteMany({ where: { userId: req.user.id, linkId: req.params.id } });
    res.json({ data: { favorite } });
  }),
);
links.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    if (link.status !== 'DELETED')
      throw new AppError(409, 'TRASH_REQUIRED', 'Move the link to trash before permanently deleting it');
    z.object({ confirmation: z.literal('DELETE') }).parse(req.body);
    await audit(req, 'link.permanently_deleted', 'link', link.id, exposeLink(link));
    await db.link.delete({ where: { id: link.id } });
    res.json({ data: { deleted: true } });
  }),
);
