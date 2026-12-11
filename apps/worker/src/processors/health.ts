import { db } from '@scalelink/database';
import { safeRequest } from '@scalelink/shared/outbound';
import { emit, notifyWorkspace } from '../jobs/events.js';
export async function health(linkId: string) {
  const link = await db.link.findUnique({ where: { id: linkId } });
  if (!link || link.status === 'DELETED') return;
  let status = 'UNKNOWN';
  let error: string | undefined;
  let httpStatus: number | undefined;
  const start = Date.now();
  try {
    const result = await safeRequest(link.destination, {
      method: 'HEAD',
      maxRedirects: 5,
      timeoutMs: 10000,
      maxBytes: 4096,
    });
    httpStatus = result.status;
    status =
      result.status >= 200 && result.status < 400
        ? 'HEALTHY'
        : result.status >= 500 || result.status === 404 || result.status === 410
          ? 'BROKEN'
          : 'DEGRADED';
  } catch (e) {
    status = 'BROKEN';
    error = e instanceof Error ? e.message.slice(0, 300) : 'REQUEST_FAILED';
  }
  await db.$transaction([
    db.healthCheckResult.create({
      data: { linkId, status, httpStatus, latencyMs: Date.now() - start, error },
    }),
    db.link.update({ where: { id: linkId }, data: { healthStatus: status, version: { increment: 1 } } }),
  ]);
  if (link.healthStatus !== status && ['HEALTHY', 'BROKEN'].includes(status)) {
    const recovered = status === 'HEALTHY';
    await emit(link.workspaceId, recovered ? 'destination.recovered' : 'destination.unhealthy', {
      linkId,
      status,
      httpStatus: httpStatus ?? null,
    });
    await notifyWorkspace(
      link.workspaceId,
      'health',
      recovered ? 'Destination recovered' : 'Destination is unhealthy',
      `${link.title || link.code}: ${status}`,
      `health-${link.id}-${start}`,
    );
  }
}
