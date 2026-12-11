import { Router } from 'express';
import { z } from 'zod';
import { db, Prisma } from '@scalelink/database';
import { rule, experimentInput, httpUrl } from '@scalelink/validation';
import { selectRule, type Rule, type Visitor } from '@scalelink/shared';
import { authenticate, verified, workspace, requireRole } from '../middleware/auth.js';
import { asyncRoute, AppError } from '../lib/core.js';
import { ownedLink, validateDestination } from '../services/links.js';
import { audit, notifyWorkspace } from '../services/events.js';
import { invalidateLink } from '../lib/redis.js';
export const routing = Router();
routing.use(authenticate, verified, workspace);
async function holdForReview(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  linkId: string,
  actor: string,
) {
  const rows = await tx.$queryRaw<
    Array<{ status: string }>
  >`SELECT status FROM "Link" WHERE id=${linkId} AND "workspaceId"=${workspaceId} FOR UPDATE`;
  if (!rows.length) throw new AppError(404, 'NOT_FOUND', 'Link not found');
  if (rows[0].status === 'QUARANTINED' || rows[0].status === 'DELETED')
    throw new AppError(403, 'LINK_UNAVAILABLE', 'This link cannot be modified');
  const settings = await tx.workspaceSettings.findUnique({ where: { workspaceId } });
  if (settings?.requireApproval) {
    await tx.link.update({
      where: { id: linkId },
      data: { status: 'PENDING', approvedAt: null, version: { increment: 1 } },
    });
    await tx.approvalRequest.updateMany({
      where: { linkId, status: 'PENDING' },
      data: { status: 'SUPERSEDED' },
    });
    await tx.approvalRequest.create({ data: { linkId, requestedBy: actor } });
  } else
    await tx.link.update({
      where: { id: linkId },
      data: { updatedAt: new Date(), version: { increment: 1 } },
    });
}
async function routingChanged(workspaceId: string, linkId: string, _actor: string) {
  const link = await ownedLink(workspaceId, linkId);
  await invalidateLink(link.domainId, link.code);
  if (link.status === 'PENDING')
    await notifyWorkspace(
      workspaceId,
      'approvals',
      'Routing changes require approval',
      link.title || link.code,
    );
}

routing.get(
  '/links/:id/rules',
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    res.json({
      data: await db.redirectRule.findMany({
        where: { linkId: req.params.id },
        orderBy: { priority: 'asc' },
      }),
    });
  }),
);
routing.put(
  '/links/:id/rules',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    if (link.status === 'QUARANTINED')
      throw new AppError(403, 'QUARANTINED', 'Administrative review required');
    const rules = z.array(rule).max(30).parse(req.body.rules);
    if (new Set(rules.map((r) => r.priority)).size !== rules.length)
      throw new AppError(422, 'DUPLICATE_PRIORITY', 'Rule priorities must be unique');
    for (const r of rules) await validateDestination(req.workspaceId, r.destination);
    await db.$transaction(async (tx) => {
      await holdForReview(tx, req.workspaceId, link.id, req.apiKeyId ?? req.user.id);
      await tx.redirectRule.deleteMany({ where: { linkId: link.id } });
      await tx.redirectRule.createMany({
        data: rules.map((r) => ({
          ...r,
          linkId: link.id,
          conditions: r.conditions as unknown as Prisma.InputJsonValue,
        })),
      });
    });
    await routingChanged(req.workspaceId, link.id, req.apiKeyId ?? req.user.id);
    await audit(req, 'rules.updated', 'link', link.id, undefined, rules);
    const signatures = rules.map((r) => JSON.stringify(r.conditions));
    res.json({
      data: await db.redirectRule.findMany({ where: { linkId: link.id }, orderBy: { priority: 'asc' } }),
      warnings: signatures
        .filter((s, i) => signatures.indexOf(s) !== i)
        .map(() => 'Identical conditions: the earlier enabled rule wins'),
    });
  }),
);
routing.post(
  '/links/:id/simulate',
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    const visitor = z
      .object({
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
      })
      .parse(req.body) satisfies Visitor;
    const rules = await db.redirectRule.findMany({ where: { linkId: link.id } });
    const selected = selectRule(rules as unknown as Rule[], visitor);
    res.json({
      data: {
        rule: selected ?? null,
        destination:
          selected?.destination ??
          (rules.some((r) => r.enabled) ? (link.fallbackUrl ?? link.destination) : link.destination),
        note: 'Simulation evaluates routing rules; availability and experiments are evaluated at redirect time.',
      },
    });
  }),
);
routing.get(
  '/experiments',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.experiment.findMany({
        where: { link: { workspaceId: req.workspaceId } },
        include: {
          variants: { where: { active: true } },
          link: { select: { id: true, title: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
routing.get(
  '/experiments/:id/results',
  asyncRoute(async (req, res) => {
    const experiment = await db.experiment.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
      include: { variants: true },
    });
    if (!experiment) throw new AppError(404, 'NOT_FOUND', 'Experiment not found');
    const ids = experiment.variants.map((v) => v.id);
    const [clicks, visitors, conversions] = await Promise.all([
      db.clickEvent.groupBy({
        by: ['variantId'],
        where: { workspaceId: req.workspaceId, variantId: { in: ids }, success: true },
        _count: true,
      }),
      db.clickEvent.groupBy({
        by: ['variantId', 'visitorId'],
        where: { workspaceId: req.workspaceId, variantId: { in: ids }, success: true },
      }),
      db.conversionEvent.groupBy({
        by: ['variantId'],
        where: { workspaceId: req.workspaceId, variantId: { in: ids } },
        _count: true,
        _sum: { value: true },
      }),
    ]);
    res.json({
      data: experiment.variants.map((v) => {
        const count = clicks.find((c) => c.variantId === v.id)?._count ?? 0;
        const conversion = conversions.find((c) => c.variantId === v.id);
        return {
          ...v,
          clicks: count,
          estimatedVisitors: visitors.filter((c) => c.variantId === v.id).length,
          conversions: conversion?._count ?? 0,
          value: Number(conversion?._sum.value ?? 0),
          conversionRate: conversion && count ? (conversion._count / count) * 100 : null,
        };
      }),
    });
  }),
);
routing.post(
  '/links/:id/experiments',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    await ownedLink(req.workspaceId, req.params.id);
    const data = experimentInput.parse(req.body);
    for (const v of data.variants) await validateDestination(req.workspaceId, v.destination);
    if (data.startsAt && data.endsAt && data.startsAt >= data.endsAt)
      throw new AppError(422, 'INVALID_DATES', 'End must follow start');
    const { variants, ...fields } = data;
    const experiment = await db.experiment.create({
      data: { ...fields, linkId: req.params.id, variants: { create: variants } },
      include: { variants: true },
    });
    await audit(req, 'experiment.created', 'experiment', experiment.id, undefined, data);
    res.status(201).json({ data: experiment });
  }),
);
routing.put(
  '/experiments/:id/configuration',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        name: z.string().min(1).max(100),
        startsAt: z.string().datetime().nullable().optional(),
        endsAt: z.string().datetime().nullable().optional(),
        variants: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string().min(1).max(100),
              destination: httpUrl,
              weight: z.number().int().min(0).max(100),
            }),
          )
          .min(2)
          .max(10)
          .refine((v) => v.reduce((sum, row) => sum + row.weight, 0) === 100, 'Weights must total 100%'),
      })
      .parse(req.body);
    const current = await db.experiment.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
      include: { variants: true },
    });
    if (!current) throw new AppError(404, 'NOT_FOUND', 'Experiment not found');
    if (!['DRAFT', 'PAUSED'].includes(current.status))
      throw new AppError(409, 'PAUSE_REQUIRED', 'Pause the experiment before changing its configuration');
    if (data.startsAt && data.endsAt && data.startsAt >= data.endsAt)
      throw new AppError(422, 'INVALID_DATES', 'End must follow start');
    const retained = data.variants.flatMap((v) => (v.id ? [v.id] : []));
    if (
      new Set(retained).size !== retained.length ||
      retained.some((id) => !current.variants.some((v) => v.id === id))
    )
      throw new AppError(422, 'INVALID_VARIANT', 'Variant IDs must belong to this experiment and be unique');
    for (const variant of data.variants) await validateDestination(req.workspaceId, variant.destination);
    await db.$transaction(async (tx) => {
      await holdForReview(tx, req.workspaceId, current.linkId, req.apiKeyId ?? req.user.id);
      const changed = await tx.experiment.updateMany({
        where: { id: current.id, status: { in: ['DRAFT', 'PAUSED'] } },
        data: {
          name: data.name,
          startsAt: data.startsAt,
          endsAt: data.endsAt,
          history: [
            ...(Array.isArray(current.history) ? current.history : []),
            { action: 'CONFIGURATION_CHANGED', at: new Date().toISOString(), variants: data.variants },
          ],
        },
      });
      if (!changed.count)
        throw new AppError(409, 'EXPERIMENT_CHANGED', 'Experiment state changed. Reload and retry.');
      await tx.experimentVariant.updateMany({
        where: { experimentId: current.id, id: { notIn: retained } },
        data: { active: false },
      });
      for (const variant of data.variants) {
        const { id, ...values } = variant;
        if (id) await tx.experimentVariant.update({ where: { id }, data: { ...values, active: true } });
        else await tx.experimentVariant.create({ data: { ...values, experimentId: current.id } });
      }
    });
    await routingChanged(req.workspaceId, current.linkId, req.apiKeyId ?? req.user.id);
    await audit(req, 'experiment.configuration_updated', 'experiment', current.id, undefined, data);
    res.json({ data: { updated: true } });
  }),
);
routing.patch(
  '/experiments/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const { status, winnerId } = z
      .object({
        status: z.enum(['RUNNING', 'PAUSED', 'STOPPED', 'SCHEDULED']),
        winnerId: z.string().optional(),
      })
      .parse(req.body);
    const current = await db.experiment.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
      include: { variants: { where: { active: true } }, link: true },
    });
    if (!current) throw new AppError(404, 'NOT_FOUND', 'Experiment not found');
    if (current.link.status === 'QUARANTINED')
      throw new AppError(403, 'QUARANTINED', 'Administrative review required');
    if (winnerId && !current.variants.some((v) => v.id === winnerId))
      throw new AppError(422, 'INVALID_VARIANT', 'Winner must belong to this experiment');
    await db.$transaction(async (tx) => {
      await holdForReview(tx, req.workspaceId, current.linkId, req.apiKeyId ?? req.user.id);
      if (['RUNNING', 'SCHEDULED'].includes(status)) {
        await tx.$queryRaw`SELECT id FROM "Link" WHERE id = ${current.linkId} FOR UPDATE`;
        if (
          await tx.experiment.count({
            where: {
              linkId: current.linkId,
              id: { not: current.id },
              status: { in: ['RUNNING', 'SCHEDULED'] },
            },
          })
        )
          throw new AppError(409, 'EXPERIMENT_RUNNING', 'Pause or stop the current experiment first');
      }
      if (winnerId) {
        const winner = current.variants.find((v) => v.id === winnerId)!;
        await validateDestination(req.workspaceId, winner.destination);
        await tx.link.update({
          where: { id: current.linkId },
          data: { destination: winner.destination, version: { increment: 1 } },
        });
      }
      await tx.experiment.update({
        where: { id: current.id },
        data: {
          status,
          winnerId,
          history: [
            ...(Array.isArray(current.history) ? current.history : []),
            {
              status,
              winnerId: winnerId ?? null,
              at: new Date().toISOString(),
              actor: req.apiKeyId ?? req.user.id,
            },
          ],
        },
      });
    });
    await routingChanged(req.workspaceId, current.linkId, req.apiKeyId ?? req.user.id);
    await audit(
      req,
      'experiment.updated',
      'experiment',
      current.id,
      { status: current.status },
      { status, winnerId },
    );
    res.json({ data: { updated: true } });
  }),
);
routing.post(
  '/conversions',
  asyncRoute(async (req, res) => {
    if (req.apiKeyId && !req.apiScopes?.includes('conversions') && !req.apiScopes?.includes('write'))
      throw new AppError(403, 'SCOPE_REQUIRED', 'Conversion ingestion scope required');
    if (!req.apiKeyId && !['OWNER', 'ADMIN', 'EDITOR'].includes(req.role))
      throw new AppError(403, 'FORBIDDEN', 'Editor access required');
    const input = z
      .object({
        linkId: z.string(),
        eventKey: z.string().min(1).max(200),
        goal: z.string().min(1).max(100),
        value: z.number().min(0).max(1e9).default(0),
        clickEventId: z.string().optional(),
      })
      .parse(req.body);
    await ownedLink(req.workspaceId, input.linkId);
    const click = input.clickEventId
      ? await db.clickEvent.findFirst({
          where: {
            id: input.clickEventId,
            linkId: input.linkId,
            workspaceId: req.workspaceId,
            success: true,
          },
        })
      : null;
    if (input.clickEventId && !click)
      throw new AppError(422, 'INVALID_CLICK', 'Click does not belong to this link');
    const { clickEventId: _click, ...data } = input;
    const conversion = await db.conversionEvent.upsert({
      where: { workspaceId_eventKey: { workspaceId: req.workspaceId, eventKey: data.eventKey } },
      create: {
        ...data,
        workspaceId: req.workspaceId,
        variantId: click?.variantId,
        visitorId: click?.visitorId,
      },
      update: {},
    });
    res.status(201).json({ data: conversion });
  }),
);
routing.get(
  '/approvals',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.approvalRequest.findMany({
        where: { link: { workspaceId: req.workspaceId } },
        include: {
          link: { select: { id: true, title: true, code: true, destination: true, status: true } },
          decisions: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    });
  }),
);
routing.post(
  '/links/:id/submit',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const link = await ownedLink(req.workspaceId, req.params.id);
    if (!['DRAFT', 'REJECTED'].includes(link.status))
      throw new AppError(409, 'INVALID_STATUS', 'Only draft or rejected links may be submitted');
    await db.$transaction([
      db.link.update({
        where: { id: link.id },
        data: { status: 'PENDING', approvedAt: null, version: { increment: 1 } },
      }),
      db.approvalRequest.create({ data: { linkId: link.id, requestedBy: req.apiKeyId ?? req.user.id } }),
    ]);
    await notifyWorkspace(req.workspaceId, 'approvals', 'Approval requested', link.title || link.code);
    res.json({ data: { submitted: true } });
  }),
);
routing.post(
  '/approvals/:id/decision',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        decision: z.enum(['APPROVED', 'REJECTED', 'CHANGES_REQUESTED']),
        comment: z.string().min(1).max(2000),
      })
      .parse(req.body);
    const request = await db.approvalRequest.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
      include: { link: true },
    });
    if (!request || request.status !== 'PENDING')
      throw new AppError(409, 'NOT_PENDING', 'Approval is no longer pending');
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Link" WHERE id=${request.linkId} FOR UPDATE`;
      const claimed = await tx.approvalRequest.updateMany({
        where: { id: request.id, status: 'PENDING' },
        data: { status: data.decision },
      });
      if (!claimed.count) throw new AppError(409, 'NOT_PENDING', 'Approval already processed');
      await tx.approvalDecision.create({ data: { ...data, requestId: request.id, actorId: req.user.id } });
      await tx.link.update({
        where: { id: request.linkId },
        data: {
          version: { increment: 1 },
          status:
            data.decision === 'APPROVED' ? 'ACTIVE' : data.decision === 'REJECTED' ? 'REJECTED' : 'DRAFT',
          approvedAt: data.decision === 'APPROVED' ? new Date() : null,
        },
      });
    });
    await invalidateLink(request.link.domainId, request.link.code);
    await audit(req, 'approval.decided', 'approval', request.id, undefined, data);
    await notifyWorkspace(req.workspaceId, 'approvals', `Link ${data.decision.toLowerCase()}`, data.comment);
    res.json({ data: { decided: true } });
  }),
);
