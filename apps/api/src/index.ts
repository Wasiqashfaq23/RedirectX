import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import swagger from 'swagger-ui-express';
import { db } from '@scalelink/database';
import { appOrigins, env } from './config/env.js';
import { errorHandler, asyncRoute, AppError } from './lib/core.js';
import { redis, jobs } from './lib/redis.js';
import { originGuard, rateLimit } from './middleware/auth.js';
import { auth } from './modules/auth.js';
import { accounts } from './modules/accounts.js';
import { workspaces } from './modules/workspaces.js';
import { links } from './modules/links.js';
import { routing } from './modules/routing.js';
import { resources } from './modules/resources.js';
import { reports, publicReports } from './modules/analytics.js';
import { integrations, notifications, abuse } from './modules/integrations.js';
import { qrExport } from './modules/qr-export.js';
import { admin } from './modules/admin.js';
import { redirects } from './routes/redirect.js';
import { bootstrap } from './bootstrap.js';
import { openapi } from './openapi.js';
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY_HOPS);
app.use(
  pinoHttp({
    redact: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
    ],
    serializers: {
      req: (r) => ({
        id: r.id,
        method: r.method,
        url: r.url?.split('?')[0]?.replace(/(\/shared\/)[^/]+/, '$1[redacted]'),
      }),
    },
  }),
);
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => callback(null, !origin || appOrigins.has(origin)),
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(cookieParser());
app.get(
  '/health',
  asyncRoute(async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    await redis.ping();
    res.json({ status: 'ok' });
  }),
);
app.get('/api/v1/openapi.json', (_req, res) => res.json(openapi));
app.use(
  '/docs',
  (_req: Request, res: Response, next: NextFunction) => {
    res.removeHeader('Content-Security-Policy');
    next();
  },
  swagger.serve,
  swagger.setup(openapi, { swaggerOptions: { persistAuthorization: false } }),
);
app.use('/api/v1', originGuard, rateLimit('api', 300, 60));
app.get('/api/v1/config', (_req, res) =>
  res.json({
    data: {
      shortBaseUrl: env.SHORT_BASE_URL,
      platformDomain: env.PLATFORM_DOMAIN,
      reputationMode: env.REPUTATION_MODE,
    },
  }),
);
app.use('/api/v1/auth', auth);
app.use('/api/v1/account', accounts);
app.use('/api/v1/workspaces', workspaces);
app.use('/api/v1/links', links);
app.use('/api/v1/notifications', notifications);
app.use('/api/v1/abuse', abuse);
app.use('/api/v1/shared', publicReports);
app.use('/api/v1/admin', admin);
app.use('/api/v1', qrExport, routing, resources, reports, integrations);
app.use('/api', (_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'API endpoint not found')));
app.use(redirects);
app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Page not found')));
app.use(errorHandler);
await bootstrap();
const server = app.listen(env.PORT, () => console.log(`ScaleLink API listening on ${env.PORT}`));
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  const timer = setTimeout(() => process.exit(1), 15000);
  timer.unref();
  server.close(async () => {
    await jobs.close();
    await redis.quit();
    await db.$disconnect();
    clearTimeout(timer);
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
