import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { z } from 'zod';
import type { RequestHandler, ErrorRequestHandler, Request, Response, NextFunction } from 'express';
import { Prisma } from '@scalelink/database';
import { env } from '../config/env.js';
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
export function encrypt(value: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', Buffer.from(env.ENCRYPTION_KEY, 'hex'), iv);
  return Buffer.concat([iv, c.update(value, 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
}
export function decrypt(value: string) {
  const b = Buffer.from(value, 'base64');
  const c = createDecipheriv('aes-256-gcm', Buffer.from(env.ENCRYPTION_KEY, 'hex'), b.subarray(0, 12));
  c.setAuthTag(b.subarray(-16));
  return Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString();
}
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function assert(value: unknown, status: number, code: string, message: string): asserts value {
  if (!value) throw new AppError(status, code, message);
}
export const asyncRoute =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (res.headersSent) {
    _next(err);
    return;
  }
  if (err?.type === 'entity.too.large') {
    res
      .status(413)
      .json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'The request body exceeds the allowed size' } });
    return;
  }
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body' } });
    return;
  }
  if (err instanceof z.ZodError) {
    res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the submitted fields',
        issues: err.flatten(),
      },
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
    res.status(409).json({
      error: {
        code: 'CONCURRENT_UPDATE',
        message: 'Another operation changed this resource. Reload and retry.',
      },
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json({ error: { code: 'CONFLICT', message: 'This value is already in use' } });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && ['P2025', 'P2003'].includes(err.code)) {
    res
      .status(409)
      .json({ error: { code: 'RESOURCE_CONFLICT', message: 'Resource is missing or still referenced' } });
    return;
  }
  const known = err instanceof AppError;
  if (!known) req.log.error({ err: { name: err?.name, code: err?.code } }, 'Request failed');
  res.status(known ? err.status : 500).json({
    error: {
      code: known ? err.code : 'INTERNAL_ERROR',
      message: known ? err.message : 'An unexpected error occurred',
      requestId: req.id,
    },
  });
};
export function publicUser(u: {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerifiedAt: Date | null;
  platformAdmin: boolean;
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl,
    emailVerified: !!u.emailVerifiedAt,
    platformAdmin: u.platformAdmin,
  };
}
