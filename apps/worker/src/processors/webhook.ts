import { createHmac } from 'node:crypto';
import { db } from '@scalelink/database';
import { safeRequest } from '@scalelink/shared/outbound';
import { decrypt } from '../context.js';
import { notifyWorkspace } from '../jobs/events.js';
export async function webhook(id: string) {
  const d = await db.webhookDelivery.findUnique({ where: { id }, include: { webhook: true } });
  if (!d || d.status === 'DELIVERED') return;
  if (!d.webhook.enabled) {
    await db.webhookDelivery.update({
      where: { id },
      data: { status: 'SKIPPED', error: 'Subscription disabled' },
    });
    return;
  }
  if (d.attempts >= 5) throw new Error('WEBHOOK_ATTEMPTS_EXHAUSTED');
  const payload = JSON.stringify(d.payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', decrypt(d.webhook.encryptedSecret))
    .update(`${timestamp}.${payload}`)
    .digest('hex');
  await db.webhookDelivery.update({
    where: { id },
    data: { attempts: { increment: 1 }, status: 'DELIVERING' },
  });
  let httpStatus: number | undefined;
  try {
    const result = await safeRequest(d.webhook.url, {
      method: 'POST',
      body: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-ScaleLink-Id': d.eventId,
        'X-ScaleLink-Timestamp': timestamp,
        'X-ScaleLink-Signature': `v1=${signature}`,
      },
      maxRedirects: 0,
      maxBytes: 16384,
      timeoutMs: 10000,
    });
    httpStatus = result.status;
    if (result.status < 200 || result.status >= 300) throw new Error(`HTTP_${result.status}`);
    await db.webhookDelivery.update({
      where: { id },
      data: { status: 'DELIVERED', deliveredAt: new Date(), httpStatus, error: null },
    });
  } catch (e) {
    await db.webhookDelivery.update({
      where: { id },
      data: {
        status: 'FAILED',
        httpStatus,
        error: e instanceof Error ? e.message.slice(0, 300) : 'DELIVERY_FAILED',
      },
    });
    if (d.attempts >= 4)
      await notifyWorkspace(
        d.webhook.workspaceId,
        'developers',
        'Webhook delivery failed',
        `${d.webhook.name}: delivery exhausted its retries`,
        `webhook-failed-${id}`,
      );
    throw e;
  }
}
