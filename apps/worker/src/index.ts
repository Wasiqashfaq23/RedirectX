import { Worker, type Job } from 'bullmq';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { env, logger, redis, queue, smtp, attachmentsSchema, decrypt } from './context.js';
import { notification } from './jobs/events.js';
import { sweep, retention } from './jobs/scheduler.js';
import { click } from './processors/click.js';
import { health } from './processors/health.js';
import { webhook } from './processors/webhook.js';
import { report } from './processors/report.js';
const worker = new Worker(
  'scalelink',
  async (job: Job) => {
    switch (job.name) {
      case 'outbox': {
        const message = await db.outboxMessage.findUnique({ where: { id: z.string().parse(job.data.id) } });
        if (!message || message.completedAt) return;
        if (message.kind === 'notification') await notification(message.payload as Record<string, unknown>);
        else {
          const data = z
            .object({
              to: z.string().email(),
              subject: z.string(),
              encryptedText: z.string(),
              attachments: attachmentsSchema,
            })
            .parse(message.payload);
          await smtp.sendMail({
            from: env.SMTP_FROM,
            to: data.to,
            subject: data.subject,
            text: decrypt(data.encryptedText),
            attachments: data.attachments,
            messageId: `<${message.id}@scalelink.local>`,
          });
        }
        await db.outboxMessage.update({ where: { id: message.id }, data: { completedAt: new Date() } });
        return;
      }
      case 'click':
        return click(z.string().parse(job.data.id));
      case 'email': {
        const data = z
          .object({ to: z.string().email(), subject: z.string(), text: z.string() })
          .parse(job.data);
        await smtp.sendMail({ from: env.SMTP_FROM, ...data });
        return;
      }
      case 'notification':
        return notification(job.data);
      case 'health':
        return health(z.string().parse(job.data.linkId));
      case 'webhook':
        return webhook(z.string().parse(job.data.id));
      case 'report':
        return report(z.string().parse(job.data.id));
      case 'sweep':
        return sweep();
      case 'retention':
        return retention();
      default:
        throw new Error('UNKNOWN_JOB');
    }
  },
  { connection: redis, concurrency: 8, limiter: { max: 100, duration: 1000 } },
);
worker.on('failed', (job, error) =>
  logger.error(
    { jobId: job?.id, type: job?.name, attempts: job?.attemptsMade, error: error.message },
    'Job failed',
  ),
);
worker.on('error', (error) => logger.error({ message: error.message }, 'Worker error'));
await queue.add('sweep', {}, { jobId: 'scheduler', repeat: { every: 60000 } });
await queue.add('retention', {}, { jobId: 'retention', repeat: { every: 86400000 } });
async function shutdown() {
  await worker.close();
  await queue.close();
  smtp.close();
  await redis.quit();
  await db.$disconnect();
}
process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());
