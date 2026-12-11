import { randomUUID } from 'node:crypto';
import { db, Prisma } from '@scalelink/database';
import { encrypt } from '../lib/core.js';
import { jobs } from '../lib/redis.js';
import type { Request } from 'express';
const sensitive = /password|secret|token|keyHash|csrf|recovery/i;
export function sanitize(value: unknown): Prisma.InputJsonValue {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !sensitive.test(k))
        .map(([k, v]) => [k, sanitize(v)]),
    );
  return typeof value === 'bigint' ? String(value) : (value as Prisma.InputJsonValue);
}
export async function audit(
  req: Request,
  action: string,
  resourceType: string,
  resourceId: string,
  before?: unknown,
  after?: unknown,
) {
  await db.auditLog.create({
    data: {
      workspaceId: req.workspaceId,
      actorId: req.apiKeyId ? `key:${req.apiKeyId}` : req.user.id,
      action,
      resourceType,
      resourceId,
      ...(before ? { before: sanitize(before) } : {}),
      ...(after ? { after: sanitize(after) } : {}),
    },
  });
  if (/^(member\.|api_key\.|settings\.|domain\.|workspace\.owner)/.test(action))
    await db.securityEvent.create({
      data: {
        workspaceId: req.workspaceId,
        userId: req.user?.id,
        type: action.toUpperCase(),
        detail: `Actor ${req.apiKeyId ? `key:${req.apiKeyId}` : req.user.id}; resource ${resourceType}/${resourceId}`,
      },
    });
}
export async function emit(
  workspaceId: string,
  event: string,
  payload: Record<string, unknown>,
  eventId = randomUUID(),
) {
  const hooks = await db.webhook.findMany({ where: { workspaceId, enabled: true, events: { has: event } } });
  for (const hook of hooks) {
    const delivery = await db.webhookDelivery.upsert({
      where: { webhookId_eventId: { webhookId: hook.id, eventId } },
      create: {
        webhookId: hook.id,
        eventId,
        event,
        payload: sanitize({ id: eventId, event, createdAt: new Date().toISOString(), data: payload }),
      },
      update: {},
    });
    await jobs.add('webhook', { id: delivery.id }, { jobId: `webhook-${delivery.id}` });
  }
}
export async function mail(to: string, subject: string, text: string) {
  const message = await db.outboxMessage.create({
    data: { kind: 'email', payload: { to, subject, encryptedText: encrypt(text) } },
  });
  await jobs.add('outbox', { id: message.id }, { jobId: `outbox-${message.id}` }).catch(() => undefined);
}
export async function notify(
  userId: string,
  category: string,
  title: string,
  body: string,
  workspaceId?: string,
  dedupeKey?: string,
) {
  const message = await db.outboxMessage.create({
    data: {
      kind: 'notification',
      payload: {
        userId,
        category,
        title,
        body,
        ...(workspaceId ? { workspaceId } : {}),
        ...(dedupeKey ? { dedupeKey } : {}),
      },
    },
  });
  await jobs.add('outbox', { id: message.id }, { jobId: `outbox-${message.id}` }).catch(() => undefined);
}
export async function notifyWorkspace(workspaceId: string, category: string, title: string, body: string) {
  const members = await db.workspaceMember.findMany({ where: { workspaceId } });
  await Promise.all(members.map((m) => notify(m.userId, category, title, body, workspaceId)));
}
