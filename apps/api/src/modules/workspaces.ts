import { Router } from 'express';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { workspaceInput, email, ipNetwork } from '@scalelink/validation';
import { asyncRoute, AppError, hash, token } from '../lib/core.js';
import { authenticate, sessionOnly, verified, workspace, requireRole } from '../middleware/auth.js';
import { audit, mail, notify } from '../services/events.js';
import { env } from '../config/env.js';
export const workspaces = Router();
workspaces.use(authenticate, sessionOnly);
workspaces.get(
  '/',
  asyncRoute(async (req, res) => {
    const memberships = await db.workspaceMember.findMany({
      where: { userId: req.user.id },
      include: { workspace: { include: { settings: true } } },
    });
    res.json({
      data: memberships.map((m) => ({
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
    });
  }),
);
workspaces.post(
  '/',
  asyncRoute(async (req, res) => {
    const input = workspaceInput.parse(req.body);
    const w = await db.workspace.create({
      data: {
        ...input,
        ownerId: req.user.id,
        members: { create: { userId: req.user.id, role: 'OWNER' } },
        settings: { create: {} },
      },
    });
    req.workspaceId = w.id;
    await audit(req, 'workspace.created', 'workspace', w.id, undefined, w);
    res.status(201).json({ data: w });
  }),
);
workspaces.post(
  '/invitations/respond',
  asyncRoute(async (req, res) => {
    const input = z.object({ token: z.string(), accept: z.boolean() }).parse(req.body);
    await db.$transaction(async (tx) => {
      const invite = await tx.invitation.findUnique({ where: { tokenHash: hash(input.token) } });
      if (!invite || invite.status !== 'PENDING' || invite.expiresAt < new Date())
        throw new AppError(400, 'INVALID_INVITATION', 'Invitation expired or already used');
      if (invite.email !== req.user.email || !req.user.emailVerifiedAt)
        throw new AppError(403, 'EMAIL_MISMATCH', 'Sign in with the verified invited email address');
      const claimed = await tx.invitation.updateMany({
        where: { id: invite.id, status: 'PENDING' },
        data: { status: input.accept ? 'ACCEPTED' : 'DECLINED' },
      });
      if (!claimed.count) throw new AppError(409, 'INVITATION_USED', 'Invitation already processed');
      if (input.accept)
        await tx.workspaceMember.upsert({
          where: { workspaceId_userId: { workspaceId: invite.workspaceId, userId: req.user.id } },
          create: { workspaceId: invite.workspaceId, userId: req.user.id, role: invite.role },
          update: {},
        });
    });
    res.json({ data: { accepted: input.accept } });
  }),
);
workspaces.use(verified, workspace);
workspaces.patch(
  '/current',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = workspaceInput.partial().parse(req.body);
    const updated = await db.workspace.update({ where: { id: req.workspaceId }, data });
    await audit(req, 'workspace.updated', 'workspace', updated.id, undefined, updated);
    res.json({ data: updated });
  }),
);
workspaces.put(
  '/current/settings',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        requireApproval: z.boolean().optional(),
        retentionDays: z.number().int().min(7).max(730).optional(),
        defaultDomainId: z.string().nullable().optional(),
        defaultExpiryDays: z.number().int().min(1).max(3650).nullable().optional(),
        prohibitedDomains: z.array(z.string().max(253)).max(200).optional(),
        allowedCountries: z.array(z.string().length(2)).optional(),
        blockedCountries: z.array(z.string().length(2)).optional(),
        ipAllowlist: z.array(ipNetwork).max(100).optional(),
        ipBlocklist: z.array(ipNetwork).max(100).optional(),
      })
      .parse(req.body);
    if (
      data.defaultDomainId &&
      !(await db.customDomain.findFirst({
        where: {
          id: data.defaultDomainId,
          verifiedAt: { not: null },
          OR: [{ workspaceId: req.workspaceId }, { platform: true }],
        },
      }))
    )
      throw new AppError(422, 'INVALID_DOMAIN', 'Select a verified workspace domain');
    const settings = await db.workspaceSettings.upsert({
      where: { workspaceId: req.workspaceId },
      create: { workspaceId: req.workspaceId, ...data },
      update: data,
    });
    await audit(req, 'settings.updated', 'workspace', req.workspaceId, undefined, data);
    res.json({ data: settings });
  }),
);
workspaces.get(
  '/current/members',
  asyncRoute(async (req, res) => {
    const [members, invitations] = await Promise.all([
      db.workspaceMember.findMany({
        where: { workspaceId: req.workspaceId },
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      }),
      db.invitation.findMany({
        where: { workspaceId: req.workspaceId, status: 'PENDING', expiresAt: { gt: new Date() } },
        select: { id: true, email: true, role: true, status: true, expiresAt: true },
      }),
    ]);
    res.json({ data: { members, invitations } });
  }),
);
workspaces.post(
  '/current/invitations',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const data = z.object({ email, role: z.enum(['ADMIN', 'EDITOR', 'VIEWER']) }).parse(req.body);
    if (data.role === 'ADMIN' && req.role !== 'OWNER')
      throw new AppError(403, 'OWNER_REQUIRED', 'Only the owner can invite administrators');
    const raw = token();
    const invite = await db.invitation.create({
      data: {
        workspaceId: req.workspaceId,
        ...data,
        tokenHash: hash(raw),
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });
    await mail(
      data.email,
      'ScaleLink workspace invitation',
      `You have been invited as ${data.role}. Accept or decline at ${env.APP_ORIGIN}/invitation?token=${raw}`,
    );
    const user = await db.user.findUnique({ where: { email: data.email } });
    if (user)
      await notify(
        user.id,
        'team',
        'Workspace invitation',
        'You have a pending invitation. Follow the link sent to your email.',
        req.workspaceId,
      );
    await audit(req, 'invitation.created', 'invitation', invite.id, undefined, data);
    res.status(201).json({ data: { id: invite.id, email: invite.email, expiresAt: invite.expiresAt } });
  }),
);
workspaces.delete(
  '/current/invitations/:id',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    await db.invitation.updateMany({
      where: { id: req.params.id, workspaceId: req.workspaceId, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });
    await audit(req, 'invitation.revoked', 'invitation', req.params.id);
    res.json({ data: { revoked: true } });
  }),
);
workspaces.patch(
  '/current/members/:userId',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const { role } = z.object({ role: z.enum(['ADMIN', 'EDITOR', 'VIEWER']) }).parse(req.body);
    const member = await db.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: req.workspaceId, userId: req.params.userId } },
    });
    if (!member) throw new AppError(404, 'NOT_FOUND', 'Member not found');
    if (member.role === 'OWNER' || ((member.role === 'ADMIN' || role === 'ADMIN') && req.role !== 'OWNER'))
      throw new AppError(
        403,
        'OWNER_REQUIRED',
        'Only the owner can manage administrators; use ownership transfer for the owner',
      );
    const changed = await db.workspaceMember.updateMany({
      where: { id: member.id, role: member.role },
      data: { role },
    });
    if (!changed.count)
      throw new AppError(409, 'MEMBER_CHANGED', 'Member permissions changed. Reload and retry.');
    await audit(req, 'member.role_changed', 'member', member.id, { role: member.role }, { role });
    await notify(
      member.userId,
      'team',
      'Workspace role changed',
      `Your role is now ${role}`,
      req.workspaceId,
    );
    res.json({ data: { updated: true } });
  }),
);
workspaces.delete(
  '/current/members/:userId',
  requireRole('ADMIN'),
  asyncRoute(async (req, res) => {
    const member = await db.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: req.workspaceId, userId: req.params.userId } },
    });
    if (!member) throw new AppError(404, 'NOT_FOUND', 'Member not found');
    if (member.role === 'OWNER' || (member.role === 'ADMIN' && req.role !== 'OWNER'))
      throw new AppError(403, 'OWNER_REQUIRED', 'This member cannot be removed by your role');
    const removed = await db.workspaceMember.deleteMany({ where: { id: member.id, role: member.role } });
    if (!removed.count)
      throw new AppError(409, 'MEMBER_CHANGED', 'Member permissions changed. Reload and retry.');
    await audit(req, 'member.removed', 'member', member.id);
    res.json({ data: { removed: true } });
  }),
);
workspaces.post(
  '/current/leave',
  asyncRoute(async (req, res) => {
    if (req.role === 'OWNER')
      throw new AppError(409, 'TRANSFER_REQUIRED', 'Transfer ownership before leaving');
    await audit(req, 'member.left', 'member', req.user.id);
    await db.workspaceMember.delete({
      where: { workspaceId_userId: { workspaceId: req.workspaceId, userId: req.user.id } },
    });
    res.json({ data: { left: true } });
  }),
);
workspaces.post(
  '/current/transfer',
  requireRole('OWNER'),
  asyncRoute(async (req, res) => {
    const { userId } = z.object({ userId: z.string() }).parse(req.body);
    if (userId === req.user.id) throw new AppError(422, 'INVALID_OWNER', 'Select another member');
    await db.$transaction(
      async (tx) => {
        const target = await tx.workspaceMember.findUnique({
          where: { workspaceId_userId: { workspaceId: req.workspaceId, userId } },
        });
        if (!target) throw new AppError(404, 'NOT_FOUND', 'New owner must be a workspace member');
        const claimed = await tx.workspace.updateMany({
          where: { id: req.workspaceId, ownerId: req.user.id },
          data: { ownerId: userId, personal: false },
        });
        if (!claimed.count) throw new AppError(409, 'OWNER_CHANGED', 'Workspace ownership has changed');
        await tx.workspaceMember.update({ where: { id: target.id }, data: { role: 'OWNER' } });
        await tx.workspaceMember.update({
          where: { workspaceId_userId: { workspaceId: req.workspaceId, userId: req.user.id } },
          data: { role: 'ADMIN' },
        });
      },
      { isolationLevel: 'Serializable' },
    );
    await audit(
      req,
      'workspace.owner_transferred',
      'workspace',
      req.workspaceId,
      { owner: req.user.id },
      { owner: userId },
    );
    res.json({ data: { transferred: true } });
  }),
);
workspaces.delete(
  '/current',
  requireRole('OWNER'),
  asyncRoute(async (req, res) => {
    z.object({ confirmation: z.literal('DELETE WORKSPACE') }).parse(req.body);
    await db.$transaction(async (tx) => {
      await tx.link.deleteMany({ where: { workspaceId: req.workspaceId } });
      await tx.customDomain.deleteMany({ where: { workspaceId: req.workspaceId } });
      await tx.workspace.delete({ where: { id: req.workspaceId, ownerId: req.user.id } });
    });
    res.json({ data: { deleted: true } });
  }),
);
