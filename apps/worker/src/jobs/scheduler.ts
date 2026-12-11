import { db } from '@scalelink/database';
import { queue } from '../context.js';
import { emit, notifyWorkspace } from './events.js';
export async function sweep() {
  const now = new Date();
  const outbox = await db.outboxMessage.findMany({ where: { completedAt: null }, take: 500 });
  for (const message of outbox)
    await queue.add('outbox', { id: message.id }, { jobId: `outbox-${message.id}` });
  const pending = await db.clickEvent.findMany({
    where: { processedAt: null },
    select: { id: true },
    take: 1000,
    orderBy: { createdAt: 'asc' },
  });
  for (const e of pending) await queue.add('click', { id: e.id }, { jobId: `click-${e.id}` });
  const deliveries = await db.webhookDelivery.findMany({ where: { status: 'PENDING' }, take: 100 });
  for (const d of deliveries) await queue.add('webhook', { id: d.id }, { jobId: `webhook-${d.id}` });
  const checks = await db.healthCheck.findMany({
    where: { enabled: true, nextCheckAt: { lte: now } },
    take: 100,
  });
  for (const c of checks) {
    const claimed = await db.healthCheck.updateMany({
      where: { linkId: c.linkId, nextCheckAt: { lte: now } },
      data: { nextCheckAt: new Date(Date.now() + c.intervalMinutes * 60000) },
    });
    if (claimed.count)
      await queue.add(
        'health',
        { linkId: c.linkId },
        { jobId: `health-${c.linkId}-${Math.floor(Date.now() / 60000)}` },
      );
  }
  const expiring = await db.link.findMany({
    where: { status: { in: ['ACTIVE', 'SCHEDULED'] }, expiresAt: { lte: new Date(Date.now() + 86400000) } },
    take: 500,
  });
  for (const l of expiring) {
    if (l.expiresAt! <= now) {
      const changed = await db.link.updateMany({
        where: { id: l.id, status: { in: ['ACTIVE', 'SCHEDULED'] } },
        data: { status: 'EXPIRED', version: { increment: 1 } },
      });
      if (changed.count) {
        await emit(l.workspaceId, 'link.expired', { id: l.id }, `expired-${l.id}-${l.expiresAt!.getTime()}`);
        await notifyWorkspace(
          l.workspaceId,
          'links',
          'Link expired',
          l.title || l.code,
          `expired-${l.id}-${l.expiresAt!.getTime()}`,
        );
      }
    } else
      await notifyWorkspace(
        l.workspaceId,
        'links',
        'Link expires soon',
        `${l.title || l.code} expires ${l.expiresAt!.toISOString()}`,
        `expiring-${l.id}-${l.expiresAt!.getTime()}`,
      );
  }
  await db.link.updateMany({
    where: {
      status: 'SCHEDULED',
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    data: { status: 'ACTIVE', version: { increment: 1 } },
  });
  const capped = await db.$queryRaw<
    Array<{ id: string; workspaceId: string; code: string; maxClicks: number | null }>
  >`SELECT id,"workspaceId",code,"maxClicks" FROM "Link" WHERE status='ACTIVE' AND (("maxClicks" IS NOT NULL AND "clickCount">="maxClicks") OR ("oneTime"=true AND "clickCount">=1)) LIMIT 500`;
  for (const l of capped) {
    const key = `threshold-${l.id}-${l.maxClicks ?? 1}`;
    await notifyWorkspace(l.workspaceId, 'links', 'Click limit reached', l.code, key);
    await emit(l.workspaceId, 'link.threshold', { id: l.id }, key);
  }
  const campaigns = await db.campaign.findMany({
    where: {
      OR: [
        { status: 'SCHEDULED', startsAt: { lte: now } },
        { status: 'ACTIVE', endsAt: { lte: now } },
      ],
    },
    take: 100,
  });
  for (const c of campaigns) {
    const ended = !!c.endsAt && c.endsAt <= now;
    const status = ended ? 'COMPLETED' : 'ACTIVE';
    const changed = await db.campaign.updateMany({ where: { id: c.id, status: c.status }, data: { status } });
    if (changed.count) {
      await emit(c.workspaceId, ended ? 'campaign.ended' : 'campaign.started', { id: c.id });
      if (ended)
        await notifyWorkspace(
          c.workspaceId,
          'campaigns',
          'Campaign completed',
          c.name,
          `campaign-end-${c.id}`,
        );
    }
  }
  await db.experiment.updateMany({
    where: { status: { in: ['RUNNING', 'SCHEDULED'] }, endsAt: { lte: now } },
    data: { status: 'STOPPED' },
  });
  const schedules = await db.reportSchedule.findMany({
    where: { enabled: true, nextRunAt: { lte: now } },
    take: 100,
  });
  for (const s of schedules) {
    await queue.add('report', { id: s.id }, { jobId: `report-${s.id}-${s.nextRunAt.getTime()}` });
    await db.reportSchedule.update({
      where: { id: s.id },
      data: { nextRunAt: new Date(Date.now() + s.intervalDays * 86400000) },
    });
  }
  const keys = await db.apiKey.findMany({
    where: { revokedAt: null, expiresAt: { gt: now, lte: new Date(Date.now() + 7 * 86400000) } },
    take: 100,
  });
  for (const key of keys)
    await notifyWorkspace(
      key.workspaceId,
      'developers',
      'API key expires soon',
      key.name,
      `key-expiry-${key.id}-${key.expiresAt!.getTime()}`,
    );
}
export async function retention() {
  await db.outboxMessage.deleteMany({ where: { completedAt: { lt: new Date(Date.now() - 7 * 86400000) } } });
  const settings = await db.workspaceSettings.findMany();
  for (const s of settings) {
    const cutoff = new Date(Date.now() - s.retentionDays * 86400000);
    await db.clickEvent.deleteMany({ where: { workspaceId: s.workspaceId, createdAt: { lt: cutoff } } });
    await db.analyticsAggregate.deleteMany({ where: { workspaceId: s.workspaceId, hour: { lt: cutoff } } });
    await db.conversionEvent.deleteMany({ where: { workspaceId: s.workspaceId, createdAt: { lt: cutoff } } });
    await db.healthCheckResult.deleteMany({
      where: { link: { workspaceId: s.workspaceId }, checkedAt: { lt: cutoff } },
    });
  }
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.accountToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.invitation.updateMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    data: { status: 'EXPIRED' },
  });
}
