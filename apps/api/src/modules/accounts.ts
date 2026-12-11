import { Router } from 'express';
import argon2 from 'argon2';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { email, password, rasterImage } from '@scalelink/validation';
import { asyncRoute, AppError, publicUser } from '../lib/core.js';
import { authenticate, sessionOnly } from '../middleware/auth.js';
import { sendToken, verifySecondFactor } from './auth.js';
export const accounts = Router();
accounts.use(authenticate, sessionOnly);
accounts.patch(
  '/',
  asyncRoute(async (req, res) => {
    const input = z
      .object({
        name: z.string().trim().min(1).max(100).optional(),
        avatarUrl: rasterImage.nullable().optional(),
      })
      .parse(req.body);
    const user = await db.user.update({ where: { id: req.user.id }, data: input });
    res.json({ data: publicUser(user) });
  }),
);
accounts.put(
  '/preferences',
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        theme: z.enum(['light', 'dark', 'system']),
        timezone: z.string().refine((v) => {
          try {
            new Intl.DateTimeFormat('en', { timeZone: v });
            return true;
          } catch {
            return false;
          }
        }, 'Invalid time zone'),
        emailNotifications: z.boolean(),
        categories: z.record(z.boolean()),
      })
      .parse(req.body);
    res.json({
      data: await db.userPreference.upsert({
        where: { userId: req.user.id },
        create: { userId: req.user.id, ...data },
        update: data,
      }),
    });
  }),
);
accounts.post(
  '/email',
  asyncRoute(async (req, res) => {
    const input = z.object({ email, password: z.string() }).parse(req.body);
    if (!(await argon2.verify(req.user.passwordHash, input.password)))
      throw new AppError(401, 'INVALID_PASSWORD', 'Incorrect password');
    await db.user.update({ where: { id: req.user.id }, data: { pendingEmail: input.email } });
    await db.accountToken.deleteMany({ where: { userId: req.user.id, kind: 'verify' } });
    await sendToken(req.user.id, input.email, 'verify', 'verify-email', input.email);
    res.json({ data: { message: 'Verification sent to the new email address' } });
  }),
);
accounts.post(
  '/password',
  asyncRoute(async (req, res) => {
    const input = z
      .object({ currentPassword: z.string(), password, code: z.string().optional() })
      .parse(req.body);
    if (!(await argon2.verify(req.user.passwordHash, input.currentPassword)))
      throw new AppError(401, 'INVALID_PASSWORD', 'Incorrect password');
    const two = await db.twoFactorCredential.findUnique({ where: { userId: req.user.id } });
    if (two?.enabled && !(await verifySecondFactor(req.user.id, req.user.email, input.code ?? '')))
      throw new AppError(401, 'INVALID_2FA', 'Two-factor code required');
    await db.$transaction([
      db.user.update({
        where: { id: req.user.id },
        data: { passwordHash: await argon2.hash(input.password, { type: argon2.argon2id }) },
      }),
      db.session.deleteMany({ where: { userId: req.user.id, id: { not: req.session!.id } } }),
    ]);
    res.json({ data: { changed: true } });
  }),
);
accounts.get(
  '/export',
  asyncRoute(async (req, res) => {
    const [preference, memberships, notifications, securityEvents] = await Promise.all([
      db.userPreference.findUnique({ where: { userId: req.user.id } }),
      db.workspaceMember.findMany({
        where: { userId: req.user.id },
        include: { workspace: { select: { id: true, name: true, slug: true } } },
      }),
      db.notification.findMany({ where: { userId: req.user.id } }),
      db.securityEvent.findMany({ where: { userId: req.user.id } }),
    ]);
    res
      .attachment('scalelink-account.json')
      .json({ profile: publicUser(req.user), preference, memberships, notifications, securityEvents });
  }),
);
accounts.delete(
  '/',
  asyncRoute(async (req, res) => {
    const input = z
      .object({
        confirmation: z.literal('DELETE MY ACCOUNT'),
        password: z.string(),
        code: z.string().optional(),
      })
      .parse(req.body);
    if (!(await argon2.verify(req.user.passwordHash, input.password)))
      throw new AppError(401, 'INVALID_PASSWORD', 'Incorrect password');
    const two = await db.twoFactorCredential.findUnique({ where: { userId: req.user.id } });
    if (two?.enabled && !(await verifySecondFactor(req.user.id, req.user.email, input.code ?? '')))
      throw new AppError(401, 'INVALID_2FA', 'Two-factor code required');
    await db.$transaction(
      async (tx) => {
        const owned = await tx.workspace.findMany({
          where: { ownerId: req.user.id },
          include: { _count: { select: { members: true } } },
        });
        if (owned.some((w) => !w.personal || w._count.members > 1))
          throw new AppError(
            409,
            'TRANSFER_REQUIRED',
            'Transfer ownership or delete your organizations before deleting your account',
          );
        for (const w of owned) {
          await tx.link.deleteMany({ where: { workspaceId: w.id } });
          await tx.customDomain.deleteMany({ where: { workspaceId: w.id } });
          await tx.workspace.delete({ where: { id: w.id } });
        }
        await tx.user.delete({ where: { id: req.user.id } });
      },
      { isolationLevel: 'Serializable' },
    );
    res.clearCookie('sl_session', { path: '/' });
    res.clearCookie('sl_csrf', { path: '/' });
    res.json({ data: { deleted: true } });
  }),
);
