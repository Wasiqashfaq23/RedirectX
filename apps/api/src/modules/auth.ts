import { Router } from 'express';
import argon2 from 'argon2';
import * as OTPAuth from 'otpauth';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { registration, login, email, password } from '@scalelink/validation';
import { asyncRoute, AppError, hash, token, encrypt, decrypt, publicUser } from '../lib/core.js';
import { authenticate, sessionOnly, rateLimit } from '../middleware/auth.js';
import { mail, notify } from '../services/events.js';
import { env } from '../config/env.js';
import type { Request, Response } from 'express';
export const auth = Router();
// Credential endpoints share the platform-configurable auth limit. Session-bound endpoints use their own limits.
const credentialPaths = new Set([
  '/register',
  '/login',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/resend-verification',
]);
const twoFactorLimit = rateLimit('2fa', 10, 600);
auth.use((req, res, next) => {
  if (req.method !== 'POST') next();
  else if (credentialPaths.has(req.path)) rateLimit('auth', 30, 600)(req, res, next);
  else if (req.path.startsWith('/2fa/')) twoFactorLimit(req, res, next);
  else next();
});
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};
async function sendToken(userId: string, to: string, kind: string, path: string, payload?: string) {
  const raw = token();
  await db.accountToken.create({
    data: {
      userId,
      kind,
      tokenHash: hash(raw),
      payload,
      expiresAt: new Date(Date.now() + (kind === 'reset' ? 3600000 : 86400000)),
    },
  });
  await mail(
    to,
    kind === 'reset' ? 'Reset your ScaleLink password' : 'Verify your ScaleLink email',
    `Open ${env.APP_ORIGIN}/${path}?token=${raw}\nThis link expires ${kind === 'reset' ? 'in one hour' : 'in 24 hours'}. If you did not request it, ignore this message.`,
  );
}
async function issueSession(userId: string, remember: boolean, req: Request, res: Response) {
  const raw = token();
  const csrf = token();
  const expiresAt = new Date(Date.now() + (remember ? 30 : 1) * 86400000);
  await db.session.create({
    data: {
      userId,
      tokenHash: hash(raw),
      csrfHash: hash(csrf),
      expiresAt,
      userAgent: (req.headers['user-agent'] ?? 'Unknown').slice(0, 500),
    },
  });
  res.cookie('sl_session', raw, { ...cookieOptions, ...(remember ? { expires: expiresAt } : {}) });
  res.cookie('sl_csrf', csrf, {
    ...cookieOptions,
    httpOnly: false,
    ...(remember ? { expires: expiresAt } : {}),
  });
  await db.securityEvent.create({ data: { userId, type: 'LOGIN', detail: 'Successful account login' } });
  await notify(
    userId,
    'security',
    'New account login',
    'A new browser session signed in to your account. Review your active sessions if this was unexpected.',
  );
}
function totp(secret: string, emailAddress: string) {
  return new OTPAuth.TOTP({
    issuer: 'ScaleLink',
    label: emailAddress,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
}
async function verifySecondFactor(userId: string, address: string, code: string) {
  const credential = await db.twoFactorCredential.findUnique({ where: { userId } });
  if (!credential?.enabled) return false;
  const delta = totp(decrypt(credential.encryptedSecret), address).validate({ token: code, window: 1 });
  if (delta !== null) {
    const counter = Math.floor(Date.now() / 30000) + delta;
    const result = await db.twoFactorCredential.updateMany({
      where: { userId, lastCounter: { lt: counter } },
      data: { lastCounter: counter },
    });
    if (result.count) return true;
  }
  const recovery = await db.recoveryCode.updateMany({
    where: { userId, codeHash: hash(code), usedAt: null },
    data: { usedAt: new Date() },
  });
  return recovery.count === 1;
}
auth.post(
  '/register',
  asyncRoute(async (req, res) => {
    const input = registration.parse(req.body);
    const policy = await db.platformSettings.findUnique({ where: { id: 'platform' } });
    if (policy?.registrationEnabled === false)
      throw new AppError(403, 'REGISTRATION_CLOSED', 'Registration is disabled');
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const user = await db.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { name: input.name, email: input.email, passwordHash, preference: { create: {} } },
      });
      await tx.workspace.create({
        data: {
          name: `${u.name}'s workspace`,
          slug: `personal-${token(8).replaceAll('_', '-').toLowerCase()}`,
          ownerId: u.id,
          personal: true,
          members: { create: { userId: u.id, role: 'OWNER' } },
          settings: { create: {} },
        },
      });
      return u;
    });
    await sendToken(user.id, user.email, 'verify', 'verify-email');
    await issueSession(user.id, false, req, res);
    res.status(201).json({ data: publicUser(user) });
  }),
);
auth.post(
  '/login',
  asyncRoute(async (req, res) => {
    const input = login.parse(req.body);
    const user = await db.user.findUnique({ where: { email: input.email }, include: { twoFactor: true } });
    const valid = user ? await argon2.verify(user.passwordHash, input.password) : false;
    if (!valid || !user || user.suspendedAt) {
      await db.securityEvent.create({
        data: {
          userId: user?.id,
          type: 'LOGIN_FAILED',
          detail: 'Invalid credentials or account unavailable',
        },
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    if (user.twoFactor?.enabled) {
      if (!input.code) {
        res.status(202).json({ data: { requiresTwoFactor: true } });
        return;
      }
      if (!(await verifySecondFactor(user.id, user.email, input.code)))
        throw new AppError(401, 'INVALID_2FA', 'Invalid or already used authentication code');
    }
    await issueSession(user.id, input.remember, req, res);
    res.json({ data: publicUser(user) });
  }),
);
auth.post(
  '/verify-email',
  asyncRoute(async (req, res) => {
    const { token: raw } = z.object({ token: z.string().min(20) }).parse(req.body);
    await db.$transaction(async (tx) => {
      const found = await tx.accountToken.findUnique({ where: { tokenHash: hash(raw) } });
      if (!found || found.kind !== 'verify' || found.expiresAt < new Date())
        throw new AppError(400, 'INVALID_TOKEN', 'Verification link is invalid or expired');
      await tx.accountToken.delete({ where: { id: found.id } });
      await tx.user.update({
        where: { id: found.userId },
        data: {
          emailVerifiedAt: new Date(),
          ...(found.payload ? { email: found.payload, pendingEmail: null } : {}),
        },
      });
    });
    res.json({ data: { verified: true } });
  }),
);
auth.post(
  '/forgot-password',
  asyncRoute(async (req, res) => {
    const input = z.object({ email }).parse(req.body);
    const user = await db.user.findUnique({ where: { email: input.email } });
    if (user) await sendToken(user.id, user.email, 'reset', 'reset-password');
    res.json({ data: { message: 'If an account exists, a reset email will arrive shortly.' } });
  }),
);
auth.post(
  '/reset-password',
  asyncRoute(async (req, res) => {
    const input = z.object({ token: z.string(), password }).parse(req.body);
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    await db.$transaction(async (tx) => {
      const found = await tx.accountToken.findUnique({ where: { tokenHash: hash(input.token) } });
      if (!found || found.kind !== 'reset' || found.expiresAt < new Date())
        throw new AppError(400, 'INVALID_TOKEN', 'Reset link is invalid or expired');
      await tx.accountToken.delete({ where: { id: found.id } });
      await tx.user.update({ where: { id: found.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: found.userId } });
      await tx.accountToken.deleteMany({ where: { userId: found.userId, kind: 'reset' } });
    });
    res.json({ data: { reset: true } });
  }),
);
auth.use(authenticate, sessionOnly);
auth.get(
  '/me',
  asyncRoute(async (req, res) => {
    const user = await db.user.findUniqueOrThrow({
      where: { id: req.user.id },
      include: {
        preference: true,
        twoFactor: { select: { enabled: true } },
        memberships: { include: { workspace: { include: { settings: true } } } },
      },
    });
    res.json({
      data: {
        ...publicUser(user),
        preference: user.preference,
        twoFactorEnabled: !!user.twoFactor?.enabled,
        memberships: user.memberships.map((m) => ({
          ...m,
          workspace: {
            ...m.workspace,
            settings: ['OWNER', 'ADMIN'].includes(m.role)
              ? m.workspace.settings
              : {
                  requireApproval: m.workspace.settings?.requireApproval,
                  defaultDomainId: m.workspace.settings?.defaultDomainId,
                },
          },
        })),
        sessionId: req.session!.id,
      },
    });
  }),
);
auth.post(
  '/resend-verification',
  asyncRoute(async (req, res) => {
    if (!req.user.emailVerifiedAt || req.user.pendingEmail)
      await sendToken(
        req.user.id,
        req.user.pendingEmail ?? req.user.email,
        'verify',
        'verify-email',
        req.user.pendingEmail ?? undefined,
      );
    res.json({ data: { sent: true } });
  }),
);
auth.post(
  '/logout',
  asyncRoute(async (req, res) => {
    await db.session.delete({ where: { id: req.session!.id } });
    res.clearCookie('sl_session', cookieOptions);
    res.clearCookie('sl_csrf', { ...cookieOptions, httpOnly: false });
    res.json({ data: { loggedOut: true } });
  }),
);
auth.get(
  '/sessions',
  asyncRoute(async (req, res) => {
    res.json({
      data: await db.session.findMany({
        where: { userId: req.user.id, expiresAt: { gt: new Date() } },
        select: { id: true, userAgent: true, createdAt: true, lastSeenAt: true, expiresAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    });
  }),
);
auth.delete(
  '/sessions/:id',
  asyncRoute(async (req, res) => {
    await db.session.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ data: { revoked: true } });
  }),
);
auth.post(
  '/logout-all',
  asyncRoute(async (req, res) => {
    await db.session.deleteMany({ where: { userId: req.user.id } });
    res.clearCookie('sl_session', cookieOptions);
    res.clearCookie('sl_csrf', { ...cookieOptions, httpOnly: false });
    res.json({ data: { loggedOut: true } });
  }),
);
auth.post(
  '/2fa/setup',
  asyncRoute(async (req, res) => {
    const { password: pass } = z.object({ password: z.string() }).parse(req.body);
    if (!(await argon2.verify(req.user.passwordHash, pass)))
      throw new AppError(401, 'INVALID_PASSWORD', 'Incorrect password');
    const current = await db.twoFactorCredential.findUnique({ where: { userId: req.user.id } });
    if (current?.enabled)
      throw new AppError(409, 'ALREADY_ENABLED', 'Two-factor authentication is already enabled');
    const secret = new OTPAuth.Secret({ size: 20 }).base32;
    await db.twoFactorCredential.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, encryptedSecret: encrypt(secret) },
      update: { encryptedSecret: encrypt(secret), lastCounter: 0 },
    });
    res.json({ data: { secret, uri: totp(secret, req.user.email).toString() } });
  }),
);
auth.post(
  '/2fa/enable',
  asyncRoute(async (req, res) => {
    const { code } = z.object({ code: z.string() }).parse(req.body);
    const credential = await db.twoFactorCredential.findUnique({ where: { userId: req.user.id } });
    if (
      !credential ||
      credential.enabled ||
      totp(decrypt(credential.encryptedSecret), req.user.email).validate({ token: code, window: 1 }) === null
    )
      throw new AppError(400, 'INVALID_2FA', 'Invalid code');
    const codes = Array.from({ length: 10 }, () => token(10));
    await db.$transaction([
      db.twoFactorCredential.update({
        where: { userId: req.user.id },
        data: { enabled: true, lastCounter: Math.floor(Date.now() / 30000) },
      }),
      db.recoveryCode.deleteMany({ where: { userId: req.user.id } }),
      db.recoveryCode.createMany({
        data: codes.map((code) => ({ userId: req.user.id, codeHash: hash(code) })),
      }),
    ]);
    res.json({ data: { recoveryCodes: codes } });
  }),
);
auth.post(
  '/2fa/disable',
  asyncRoute(async (req, res) => {
    const { password: pass, code } = z.object({ password: z.string(), code: z.string() }).parse(req.body);
    if (
      !(await argon2.verify(req.user.passwordHash, pass)) ||
      !(await verifySecondFactor(req.user.id, req.user.email, code))
    )
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Password or code is incorrect');
    await db.$transaction([
      db.twoFactorCredential.delete({ where: { userId: req.user.id } }),
      db.recoveryCode.deleteMany({ where: { userId: req.user.id } }),
    ]);
    res.json({ data: { disabled: true } });
  }),
);
export { sendToken, verifySecondFactor };
