import { createCipheriv, randomBytes } from 'node:crypto';
import PDFDocument from 'pdfkit';
import { db } from '@scalelink/database';
import { analytics, analyticsFilter } from '@scalelink/database/analytics';
import { csv } from '@scalelink/shared';
import { env, queue } from '../context.js';
export async function report(id: string) {
  const schedule = await db.reportSchedule.findUnique({ where: { id }, include: { report: true } });
  if (!schedule?.enabled) return;
  const filters = schedule.report.filters as Record<string, string>;
  const data = await analytics(
    schedule.report.workspaceId,
    analyticsFilter.parse({
      ...filters,
      from: filters.from ?? new Date(Date.now() - schedule.intervalDays * 86400000),
      to: filters.to ?? new Date(),
    }),
  );
  const body = `Period: ${data.from.toISOString()} to ${data.to.toISOString()}\nSuccessful redirects: ${data.clicks}\nFailed attempts: ${data.failures}\nEstimated visitors: ${data.uniqueVisitors}\nRecorded conversions: ${data.conversions?.count ?? 'Not attributable to this filter'}\n${data.estimateNote}\nIP Geolocation by DB-IP: https://db-ip.com\nOpen ${env.APP_ORIGIN}/app/analytics for interactive charts.`;
  const document = new PDFDocument();
  const chunks: Buffer[] = [];
  const pdf = new Promise<Buffer>((resolve, reject) => {
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
  });
  document.fontSize(20).text(schedule.report.name);
  document.moveDown().fontSize(11).text(body);
  document.moveDown().text('Top-performing links');
  for (const link of data.topLinks) document.text(`${link.title || link.code}: ${link.clicks} clicks`);
  document.end();
  const attachments = [
    {
      filename: 'report.pdf',
      content: (await pdf).toString('base64'),
      encoding: 'base64' as const,
      contentType: 'application/pdf' as const,
    },
    {
      filename: 'traffic.csv',
      content: Buffer.from(csv(data.series)).toString('base64'),
      encoding: 'base64' as const,
      contentType: 'text/csv' as const,
    },
  ];
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(env.ENCRYPTION_KEY, 'hex'), iv);
  const encryptedText = Buffer.concat([
    iv,
    cipher.update(body, 'utf8'),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64');
  const messageId = `report-${id}-${Math.floor(Date.now() / 86400000)}`;
  const message = await db.outboxMessage.upsert({
    where: { id: messageId },
    create: {
      id: messageId,
      kind: 'email',
      payload: {
        to: schedule.recipient,
        subject: `ScaleLink report: ${schedule.report.name}`,
        encryptedText,
        attachments,
      },
    },
    update: {},
  });
  await queue.add('outbox', { id: message.id }, { jobId: `outbox-${message.id}` });
}
