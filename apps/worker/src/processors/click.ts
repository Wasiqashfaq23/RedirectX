import { db } from '@scalelink/database';
export async function click(id: string) {
  await db.$transaction(async (tx) => {
    const event = await tx.clickEvent.findUnique({ where: { id } });
    if (!event || event.processedAt) return;
    const claimed = await tx.clickEvent.updateMany({
      where: { id, processedAt: null },
      data: { processedAt: new Date() },
    });
    if (!claimed.count) return;
    const hour = new Date(event.createdAt);
    hour.setUTCMinutes(0, 0, 0);
    await tx.analyticsAggregate.upsert({
      where: { linkId_hour: { linkId: event.linkId, hour } },
      create: {
        workspaceId: event.workspaceId,
        linkId: event.linkId,
        hour,
        clicks: event.success ? 1 : 0,
        failures: event.success ? 0 : 1,
        bots: event.bot ? 1 : 0,
        qrClicks: event.success && event.qrCodeId ? 1 : 0,
      },
      update: {
        clicks: { increment: event.success ? 1 : 0 },
        failures: { increment: event.success ? 0 : 1 },
        bots: { increment: event.bot ? 1 : 0 },
        qrClicks: { increment: event.success && event.qrCodeId ? 1 : 0 },
      },
    });
  });
}
