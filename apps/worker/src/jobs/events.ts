import { randomUUID } from 'node:crypto';
import { db, Prisma } from '@scalelink/database';
import { z } from 'zod';
import { queue } from '../context.js';
export async function emit(
  workspaceId: string,
  event: string,
  data: Record<string, unknown>,
  eventId: string = randomUUID(),
) {
  const hooks = await db.webhook.findMany({ where: { workspaceId, enabled: true, events: { has: event } } });
  for (const hook of hooks) {
    const d = await db.webhookDelivery.upsert({
      where: { webhookId_eventId: { webhookId: hook.id, eventId } },
      create: {
        webhookId: hook.id,
        eventId,
        event,
        payload: {
          id: eventId,
          event,
          createdAt: new Date().toISOString(),
          data: data as Prisma.InputJsonObject,
        },
      },
      update: {},
    });
    await queue.add('webhook', { id: d.id }, { jobId: `webhook-${d.id}` });
  }
}
export async function notifyWorkspace(
  workspaceId: string,
  category: string,
  title: string,
  body: string,
  key: string,
) {
  const members = await db.workspaceMember.findMany({ where: { workspaceId } });
  for (const m of members)
    await queue.add(
      'notification',
      { userId: m.userId, workspaceId, category, title, body, dedupeKey: `${key}-${m.userId}` },
      { jobId: `notification-${key}-${m.userId}` },
    );
}
export async function notification(data: Record<string, unknown>) {
  const input = z
    .object({
      userId: z.string(),
      workspaceId: z.string().optional(),
      category: z.string(),
      title: z.string(),
      body: z.string(),
      dedupeKey: z.string().optional(),
    })
    .parse(data);
  const user = await db.user.findUnique({ where: { id: input.userId }, include: { preference: true } });
  if (!user) return;
  const categories = user.preference?.categories as Record<string, boolean> | undefined;
  if (categories?.[input.category] === false) return;
  if (input.dedupeKey && (await db.notification.findUnique({ where: { dedupeKey: input.dedupeKey } })))
    return;
  const saved = input.dedupeKey
    ? await db.notification.upsert({ where: { dedupeKey: input.dedupeKey }, create: input, update: {} })
    : await db.notification.create({ data: input });
  if (user.preference?.emailNotifications !== false)
    await queue.add(
      'email',
      { to: user.email, subject: input.title, text: input.body },
      { jobId: `email-notification-${saved.id}` },
    );
}
