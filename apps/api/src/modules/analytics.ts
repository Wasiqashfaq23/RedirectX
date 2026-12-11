import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { csv, effectiveStatus } from '@scalelink/shared';
import { authenticate, workspace, requireRole } from '../middleware/auth.js';
import { asyncRoute, AppError, token, hash } from '../lib/core.js';
import { analytics, analyticsFilter } from '../services/analytics.js';
import { env } from '../config/env.js';
export const reports = Router();
reports.use(authenticate, workspace);
reports.get(
  '/analytics',
  asyncRoute(async (req, res) => {
    const data = await analytics(req.workspaceId, analyticsFilter.parse(req.query));
    if (req.query.format === 'csv') res.attachment('analytics.csv').type('text/csv').send(csv(data.series));
    else if (req.query.format === 'json') res.attachment('analytics.json').json(data);
    else if (req.query.format === 'pdf') {
      const doc = new PDFDocument();
      res.attachment('analytics.pdf').type('application/pdf');
      doc.pipe(res);
      doc.fontSize(22).text('ScaleLink analytics report');
      doc.fontSize(11).text(`${data.from.toISOString()} — ${data.to.toISOString()}`);
      doc
        .moveDown()
        .text(
          `Successful redirects: ${data.clicks}\nEstimated unique visitors: ${data.uniqueVisitors}\nFailed attempts: ${data.failures}\nConversions: ${data.conversions?.count ?? 'Not attributable to this filter'}`,
        );
      doc.moveDown().text(data.estimateNote).text('IP Geolocation by DB-IP: https://db-ip.com');
      for (const row of data.series) doc.text(`${row.date.toISOString()}: ${row.clicks} clicks`);
      doc.end();
    } else res.json({ data });
  }),
);
reports.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const filter = analyticsFilter.parse(req.query);
    const [data, links, campaigns, pending, recent, activity] = await Promise.all([
      analytics(req.workspaceId, filter),
      db.link.findMany({
        where: { workspaceId: req.workspaceId },
        select: { status: true, startsAt: true, expiresAt: true, healthStatus: true },
      }),
      db.campaign.count({ where: { workspaceId: req.workspaceId, status: 'ACTIVE' } }),
      db.approvalRequest.count({ where: { link: { workspaceId: req.workspaceId }, status: 'PENDING' } }),
      db.link.findMany({
        where: { workspaceId: req.workspaceId, status: { not: 'DELETED' } },
        select: {
          id: true,
          title: true,
          code: true,
          destination: true,
          createdAt: true,
          status: true,
          clickCount: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      db.auditLog.findMany({
        where: { workspaceId: req.workspaceId },
        select: { id: true, action: true, resourceType: true, resourceId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);
    const statuses: Record<string, number> = {};
    for (const link of links) {
      const status = effectiveStatus(link);
      statuses[status] = (statuses[status] ?? 0) + 1;
    }
    res.json({
      data: {
        ...data,
        totalLinks: links.filter((l) => l.status !== 'DELETED').length,
        statuses,
        activeCampaigns: campaigns,
        pendingApprovals: pending,
        brokenDestinations: links.filter((l) => l.healthStatus === 'BROKEN').length,
        recentLinks: recent,
        recentActivity: activity,
      },
    });
  }),
);
reports.get(
  '/reports',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.savedReport.findMany({
        where: { workspaceId: req.workspaceId },
        include: { schedules: true, shares: { select: { id: true, expiresAt: true, revokedAt: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
reports.post(
  '/reports',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({ name: z.string().min(1).max(100), filters: z.record(z.string()) })
      .parse(req.body);
    analyticsFilter.parse(data.filters);
    res.status(201).json({
      data: await db.savedReport.create({
        data: { ...data, workspaceId: req.workspaceId, createdBy: req.apiKeyId ?? req.user.id },
      }),
    });
  }),
);
reports.delete(
  '/reports/:id',
  requireRole('EDITOR'),
  asyncRoute(async (req, res) => {
    await db.savedReport.deleteMany({ where: { id: req.params.id, workspaceId: req.workspaceId } });
    res.json({ data: { deleted: true } });
  }),
);
reports.post(
  '/reports/:id/share',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const { days } = z.object({ days: z.number().int().min(1).max(90).default(7) }).parse(req.body);
    const report = await db.savedReport.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!report) throw new AppError(404, 'NOT_FOUND', 'Report not found');
    const raw = token();
    const share = await db.sharedReport.create({
      data: { reportId: report.id, tokenHash: hash(raw), expiresAt: new Date(Date.now() + days * 86400000) },
    });
    res
      .status(201)
      .json({ data: { id: share.id, url: `${env.APP_ORIGIN}/shared/${raw}`, expiresAt: share.expiresAt } });
  }),
);
reports.delete(
  '/reports/shares/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.sharedReport.updateMany({
      where: { id: req.params.id, report: { workspaceId: req.workspaceId } },
      data: { revokedAt: new Date() },
    });
    res.json({ data: { revoked: true } });
  }),
);
reports.post(
  '/reports/:id/schedules',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({ recipient: z.string().email(), intervalDays: z.number().int().min(1).max(90) })
      .parse(req.body);
    const report = await db.savedReport.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
    });
    if (!report) throw new AppError(404, 'NOT_FOUND', 'Report not found');
    res.status(201).json({
      data: await db.reportSchedule.create({
        data: {
          ...data,
          reportId: report.id,
          nextRunAt: new Date(Date.now() + data.intervalDays * 86400000),
        },
      }),
    });
  }),
);
reports.delete(
  '/reports/schedules/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.reportSchedule.deleteMany({
      where: { id: req.params.id, report: { workspaceId: req.workspaceId } },
    });
    res.json({ data: { deleted: true } });
  }),
);
export const publicReports = Router();
publicReports.get(
  '/:token',
  asyncRoute(async (req, res) => {
    const report = await db.sharedReport.findUnique({
      where: { tokenHash: hash(req.params.token) },
      include: { report: { include: { workspace: true } } },
    });
    if (!report || report.revokedAt || report.expiresAt < new Date() || report.report.workspace.suspendedAt)
      throw new AppError(404, 'NOT_FOUND', 'Shared report unavailable');
    res.json({
      data: {
        name: report.report.name,
        ...(await analytics(report.report.workspaceId, analyticsFilter.parse(report.report.filters))),
      },
    });
  }),
);
