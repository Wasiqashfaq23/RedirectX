import type { RequestHandler } from 'express';
import { db, type User, type Session } from '@scalelink/database';
import { roleRank, type WorkspaceRole } from '@scalelink/shared';
import { asyncRoute, AppError, hash } from '../lib/core.js';
import { limit, redis } from '../lib/redis.js';
import { appOrigins, env } from '../config/env.js';
declare global {
  namespace Express {
    interface Request {
      user: User;
      session?: Session;
      workspaceId: string;
      role: WorkspaceRole;
      apiKeyId?: string;
      apiScopes?: string[];
    }
  }
}
export const authenticate = asyncRoute(async (req, res, next) => {
  if (req.session || req.apiKeyId) {
    next();
    return;
  }
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;
  if (bearer) {
    const key = await db.apiKey.findUnique({
      where: { keyHash: hash(bearer) },
      include: { workspace: true },
    });
    if (!key || key.revokedAt || (key.expiresAt && key.expiresAt < new Date()) || key.workspace.suspendedAt)
      throw new AppError(401, 'INVALID_API_KEY', 'API key is invalid or expired');
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const usage = await db.apiUsage.upsert({
      where: { keyId_day: { keyId: key.id, day } },
      create: { keyId: key.id, day, count: 1 },
      update: { count: { increment: 1 } },
    });
    const allowance = await limit(`key:${key.id}`, key.rateLimit, 60);
    res.setHeader('RateLimit-Remaining', allowance.remaining);
    if (!allowance.allowed || usage.count > key.dailyQuota) {
      if (await redis.set(`security-api-quota:${key.id}`, '1', 'EX', 3600, 'NX'))
        await db.securityEvent.create({
          data: {
            workspaceId: key.workspaceId,
            type: 'API_QUOTA_EXCEEDED',
            detail: `API key ${key.prefix} exceeded its configured quota`,
          },
        });
      throw new AppError(429, 'RATE_LIMIT', 'API quota exceeded');
    }
    if (['GET', 'HEAD'].includes(req.method) && !key.scopes.some((s) => ['read', 'write'].includes(s)))
      throw new AppError(403, 'SCOPE_REQUIRED', 'Read scope required');
    await db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
    req.apiKeyId = key.id;
    req.workspaceId = key.workspaceId;
    req.apiScopes = key.scopes;
    req.role = key.scopes.includes('write') ? 'EDITOR' : 'VIEWER';
    next();
    return;
  }
  const raw = req.cookies.sl_session;
  if (!raw) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in');
  const session = await db.session.findUnique({ where: { tokenHash: hash(raw) }, include: { user: true } });
  if (!session || session.expiresAt < new Date() || session.user.suspendedAt)
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired');
  req.user = session.user;
  req.session = session;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const csrf = req.headers['x-csrf-token'];
    if (typeof csrf !== 'string' || hash(csrf) !== session.csrfHash) {
      await db.securityEvent.create({
        data: {
          userId: session.userId,
          type: 'CSRF_DENIED',
          detail: 'A session request failed CSRF validation',
        },
      });
      throw new AppError(403, 'CSRF', 'Invalid request token');
    }
  }
  if (Date.now() - session.lastSeenAt.getTime() > 300000)
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  next();
});
export const sessionOnly: RequestHandler = (req, _res, next) => {
  if (req.apiKeyId) next(new AppError(403, 'SESSION_REQUIRED', 'Use an authenticated browser session'));
  else next();
};
export const verified: RequestHandler = (req, _res, next) => {
  if (!req.apiKeyId && !req.user.emailVerifiedAt)
    next(new AppError(403, 'EMAIL_UNVERIFIED', 'Verify your email before managing links'));
  else next();
};
export const workspace = asyncRoute(async (req, _res, next) => {
  const id = req.headers['x-workspace-id'];
  if (typeof id !== 'string') throw new AppError(400, 'WORKSPACE_REQUIRED', 'Select a workspace');
  if (req.apiKeyId) {
    if (req.workspaceId !== id) throw new AppError(403, 'FORBIDDEN', 'Workspace access denied');
    next();
    return;
  }
  const member = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: id, userId: req.user.id } },
    include: { workspace: true },
  });
  if (!member || member.workspace.suspendedAt)
    throw new AppError(403, 'FORBIDDEN', 'Workspace access denied');
  req.workspaceId = id;
  req.role = member.role;
  next();
});
export const requireRole = (role: WorkspaceRole): RequestHandler =>
  asyncRoute(async (req, _res, next) => {
    if (roleRank[req.role] < roleRank[role]) {
      await db.auditLog.create({
        data: {
          workspaceId: req.workspaceId,
          actorId: req.apiKeyId ? `key:${req.apiKeyId}` : req.user.id,
          action: 'permission.denied',
          resourceType: 'permission',
          resourceId: req.path,
          outcome: 'DENIED',
        },
      });
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission for this action');
    }
    next();
  });
export const platformAdmin: RequestHandler = (req, _res, next) => {
  if (req.apiKeyId || !req.user.platformAdmin)
    next(new AppError(403, 'FORBIDDEN', 'Platform administrator access required'));
  else next();
};
export const originGuard: RequestHandler = (req, _res, next) => {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    !appOrigins.has(req.headers.origin ?? '') &&
    (!req.headers.authorization?.startsWith('Bearer sl_') ||
      !!req.cookies.sl_session ||
      req.path.startsWith('/auth') ||
      req.path.startsWith('/abuse'))
  )
    next(new AppError(403, 'ORIGIN', 'Requests must come from the configured application origin'));
  else next();
};
export const rateLimit = (prefix: string, max = 30, seconds = 60) =>
  asyncRoute(async (req, res, next) => {
    const policy = ['auth', 'api'].includes(prefix)
      ? await db.platformSettings.findUnique({ where: { id: 'platform' } })
      : null;
    const effectiveMax =
      prefix === 'auth'
        ? (policy?.authRateLimit ?? max)
        : prefix === 'api'
          ? (policy?.apiRateLimit ?? max)
          : max;
    // Signed-in browsers are limited per session so colleagues behind one NAT address do not share a
    // budget. Anonymous traffic is limited per IP; API keys have their own per-key limits.
    const subject =
      prefix === 'api' && typeof req.cookies.sl_session === 'string'
        ? `session:${hash(req.cookies.sl_session)}`
        : (req.ip ?? 'unknown');
    let result = await limit(`${prefix}:${hash(subject)}`, effectiveMax, seconds);
    // Unverified cookies must not bypass the address limit entirely: keep a looser per-IP ceiling.
    if (result.allowed && subject.startsWith('session:')) {
      const perAddress = await limit(`${prefix}-ip:${hash(req.ip ?? 'unknown')}`, effectiveMax * 10, seconds);
      if (!perAddress.allowed) result = perAddress;
    }
    res.setHeader('RateLimit-Remaining', result.remaining);
    if (!result.allowed) {
      res.setHeader('Retry-After', seconds);
      throw new AppError(429, 'RATE_LIMIT', 'Too many requests. Try again shortly.');
    }
    next();
  });
