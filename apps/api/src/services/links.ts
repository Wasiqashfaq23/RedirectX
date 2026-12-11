import argon2 from 'argon2';
import { db, Prisma, type Link } from '@scalelink/database';
import { linkInput } from '@scalelink/validation';
import { canTransition, effectiveStatus, reservedCodes } from '@scalelink/shared';
import type { Request } from 'express';
import { AppError, token } from '../lib/core.js';
import { audit, emit, notifyWorkspace, sanitize } from './events.js';
import { invalidateLink, limit } from '../lib/redis.js';
import { env } from '../config/env.js';
import { safeRequest, publicAddress } from '@scalelink/shared/outbound';
import ipaddr from 'ipaddr.js';
export const linkInclude = {
  domain: { select: { id: true, hostname: true, platform: true, verifiedAt: true, tlsStatus: true } },
  tags: { include: { tag: true } },
  campaign: true,
  folder: true,
  healthCheck: true,
} satisfies Prisma.LinkInclude;
export function exposeLink<T extends Link>(link: T) {
  const { passwordHash, ...safe } = link;
  return { ...safe, passwordProtected: !!passwordHash, effectiveStatus: effectiveStatus(link) };
}
export async function ownedLink(workspaceId: string, id: string) {
  const link = await db.link.findFirst({ where: { id, workspaceId }, include: linkInclude });
  if (!link) throw new AppError(404, 'NOT_FOUND', 'Link not found');
  return link;
}
/** Status change for quarantine/restore. Restore returns a wrongly flagged link to its pre-quarantine state. */
export function moderationChange(link: Link, action: 'QUARANTINE' | 'RESTORE') {
  if (action === 'QUARANTINE')
    return {
      version: { increment: 1 },
      status: 'QUARANTINED' as const,
      previousStatus: link.status === 'QUARANTINED' ? link.previousStatus : link.status,
      approvedAt: null,
    };
  if (link.status !== 'QUARANTINED')
    throw new AppError(409, 'NOT_QUARANTINED', 'Only quarantined links can be restored');
  const restored =
    link.previousStatus && !['QUARANTINED', 'DELETED', 'PENDING'].includes(link.previousStatus)
      ? link.previousStatus
      : 'DRAFT';
  return {
    version: { increment: 1 },
    status: restored,
    previousStatus: 'QUARANTINED' as const,
    // The moderator reviewed the destination, which satisfies an approval requirement.
    approvedAt: ['ACTIVE', 'SCHEDULED'].includes(restored) ? new Date() : null,
  };
}
/** Rejects loopback, private, link-local and metadata hosts written as literals. DNS-based checks happen at request time. */
export function assertPublicHost(url: string) {
  const hostname = new URL(url).hostname.toLowerCase();
  const literal = hostname.replace(/^\[|\]$/g, '');
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    (ipaddr.isValid(literal) && !publicAddress(literal))
  )
    throw new AppError(422, 'PRIVATE_DESTINATION', 'URLs must point to publicly reachable addresses');
}
export async function validateDestination(workspaceId: string, url: string) {
  assertPublicHost(url);
  const hostname = new URL(url).hostname.toLowerCase();
  const [settings, blocked] = await Promise.all([
    db.workspaceSettings.findUnique({ where: { workspaceId } }),
    db.blockedDomain.findMany(),
  ]);
  const prohibited = [...(settings?.prohibitedDomains ?? []), ...blocked.map((b) => b.hostname)];
  if (prohibited.some((d) => hostname === d || hostname.endsWith(`.${d}`)))
    throw new AppError(422, 'BLOCKED_DESTINATION', 'This destination domain is prohibited');
  if (env.REPUTATION_MODE === 'external') {
    if (!env.REPUTATION_URL || !env.REPUTATION_API_KEY)
      throw new AppError(
        503,
        'REPUTATION_UNAVAILABLE',
        'External reputation checking is configured but unavailable',
      );
    const result = await safeRequest(env.REPUTATION_URL, {
      method: 'POST',
      body: JSON.stringify({ url }),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.REPUTATION_API_KEY}` },
      maxRedirects: 0,
    });
    if (result.status !== 200)
      throw new AppError(503, 'REPUTATION_UNAVAILABLE', 'Reputation provider is unavailable');
    const answer = JSON.parse(result.body) as { safe?: boolean };
    if (answer.safe !== true)
      throw new AppError(
        422,
        'UNSAFE_DESTINATION',
        'Destination was not approved by the configured reputation provider',
      );
  }
}
async function validateRelations(
  workspaceId: string,
  data: { folderId?: string | null; campaignId?: string | null; tags?: string[] },
) {
  if (data.folderId && !(await db.folder.findFirst({ where: { id: data.folderId, workspaceId } })))
    throw new AppError(422, 'INVALID_FOLDER', 'Folder does not belong to this workspace');
  if (data.campaignId && !(await db.campaign.findFirst({ where: { id: data.campaignId, workspaceId } })))
    throw new AppError(422, 'INVALID_CAMPAIGN', 'Campaign does not belong to this workspace');
  if (
    data.tags?.length &&
    (await db.tag.count({ where: { id: { in: [...new Set(data.tags)] }, workspaceId } })) !==
      new Set(data.tags).size
  )
    throw new AppError(422, 'INVALID_TAG', 'Tags must belong to this workspace');
}
async function createUnique<T>(create: () => Promise<T>, custom: boolean): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await create();
    } catch (error) {
      if (
        custom ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2002' ||
        attempt === 4
      )
        throw error;
    }
  }
  throw new AppError(409, 'ALIAS_CONFLICT', 'Could not allocate a unique alias');
}
function generatedCode() {
  let code: string;
  do {
    code = token(6);
  } while (reservedCodes.has(code.toLowerCase()));
  return code;
}
export async function createLink(req: Request, input: unknown, sourceId?: string) {
  const source = sourceId
    ? await db.link.findFirst({
        where: { id: sourceId, workspaceId: req.workspaceId },
        include: {
          rules: true,
          experiments: { include: { variants: { where: { active: true } } } },
          healthCheck: true,
        },
      })
    : null;
  if (sourceId && !source) throw new AppError(404, 'NOT_FOUND', 'Source link not found');
  const data = linkInput.parse(input);
  const settings = await db.workspaceSettings.findUnique({ where: { workspaceId: req.workspaceId } });
  const policy = await db.platformSettings.findUnique({ where: { id: 'platform' } });
  if (!(await limit(`create:${req.workspaceId}`, policy?.creationRateLimit ?? 60, 60)).allowed) {
    await db.securityEvent.create({
      data: {
        workspaceId: req.workspaceId,
        userId: req.user?.id,
        type: 'CREATION_RATE_LIMIT',
        detail: 'Workspace link creation quota exceeded',
      },
    });
    throw new AppError(429, 'RATE_LIMIT', 'Workspace creation rate exceeded');
  }
  await validateRelations(req.workspaceId, data);
  await validateDestination(req.workspaceId, data.destination);
  if (data.fallbackUrl) await validateDestination(req.workspaceId, data.fallbackUrl);
  if (data.startsAt && data.expiresAt && new Date(data.startsAt) >= new Date(data.expiresAt))
    throw new AppError(422, 'INVALID_DATES', 'Expiration must follow activation');
  const domain = await db.customDomain.findFirst({
    where: {
      ...(data.domainId || settings?.defaultDomainId
        ? { id: data.domainId ?? settings!.defaultDomainId! }
        : { platform: true }),
      verifiedAt: { not: null },
      OR: [{ workspaceId: req.workspaceId }, { platform: true }],
    },
  });
  if (!domain) throw new AppError(422, 'INVALID_DOMAIN', 'Select a verified domain');
  if (!['DRAFT', 'ACTIVE', 'SCHEDULED', 'PENDING'].includes(data.status))
    throw new AppError(422, 'INVALID_STATUS', 'New links must be draft, active, scheduled or pending');
  if (source) {
    for (const rule of source.rules) await validateDestination(req.workspaceId, rule.destination);
    for (const experiment of source.experiments)
      for (const variant of experiment.variants)
        await validateDestination(req.workspaceId, variant.destination);
  }
  const { password, tags, domainId: _domainId, code, ...fields } = data;
  const status = settings?.requireApproval && fields.status !== 'DRAFT' ? 'PENDING' : fields.status;
  const passwordHash =
    source?.passwordHash ?? (password ? await argon2.hash(password, { type: argon2.argon2id }) : null);
  const link = await createUnique(
    () =>
      db.link.create({
        data: {
          ...fields,
          status,
          expiresAt:
            fields.expiresAt ??
            (settings?.defaultExpiryDays
              ? new Date(Date.now() + settings.defaultExpiryDays * 86400000)
              : null),
          workspaceId: req.workspaceId,
          domainId: domain.id,
          code: code ?? generatedCode(),
          createdBy: req.apiKeyId ?? req.user.id,
          passwordHash,
          ...(source
            ? {
                rules: {
                  create: source.rules.map((r) => ({
                    name: r.name,
                    priority: r.priority,
                    enabled: r.enabled,
                    destination: r.destination,
                    conditions: r.conditions as Prisma.InputJsonValue,
                  })),
                },
                experiments: {
                  create: source.experiments.map((e) => ({
                    name: e.name,
                    status: 'DRAFT',
                    startsAt: e.startsAt,
                    endsAt: e.endsAt,
                    variants: {
                      create: e.variants.map((v) => ({
                        name: v.name,
                        destination: v.destination,
                        weight: v.weight,
                      })),
                    },
                  })),
                },
                ...(source.healthCheck
                  ? {
                      healthCheck: {
                        create: {
                          enabled: source.healthCheck.enabled,
                          intervalMinutes: source.healthCheck.intervalMinutes,
                        },
                      },
                    }
                  : {}),
              }
            : {}),
          utm: fields.utm,
          tags: { create: [...new Set(tags)].map((tagId) => ({ tagId })) },
          ...(status === 'PENDING'
            ? { approvals: { create: { requestedBy: req.apiKeyId ?? req.user.id } } }
            : {}),
        },
        include: linkInclude,
      }),
    Boolean(code),
  );
  await audit(req, 'link.created', 'link', link.id, undefined, exposeLink(link));
  await emit(req.workspaceId, 'link.created', { id: link.id, code: link.code });
  if (status === 'PENDING')
    await notifyWorkspace(req.workspaceId, 'approvals', 'Link awaiting approval', link.title || link.code);
  return exposeLink(link);
}
export async function updateLink(req: Request, id: string, input: unknown) {
  const before = await ownedLink(req.workspaceId, id);
  const data = linkInput.partial().omit({ code: true, domainId: true }).parse(input);
  await validateRelations(req.workspaceId, data);
  if (data.destination) await validateDestination(req.workspaceId, data.destination);
  if (data.fallbackUrl) await validateDestination(req.workspaceId, data.fallbackUrl);
  const settings = await db.workspaceSettings.findUnique({ where: { workspaceId: req.workspaceId } });
  if (before.status === 'QUARANTINED')
    throw new AppError(403, 'QUARANTINED', 'Quarantined links require administrative review');
  if (data.status && !canTransition(before.status, data.status))
    throw new AppError(422, 'INVALID_TRANSITION', `Cannot move ${before.status} to ${data.status}`);
  if (data.status === 'QUARANTINED' || data.status === 'REJECTED')
    throw new AppError(403, 'MODERATION_REQUIRED', 'Use the review workflow');
  const { password, tags, ...fields } = data;
  const routingChanged = [
    'destination',
    'fallbackUrl',
    'password',
    'oneTime',
    'maxClicks',
    'preview',
    'conversionTracking',
    'allowedCountries',
    'blockedCountries',
    'ipAllowlist',
    'ipBlocklist',
    'utm',
  ].some((k) => Object.hasOwn(data, k));
  let status = fields.status ?? before.status;
  if (
    settings?.requireApproval &&
    (routingChanged || ['ACTIVE', 'SCHEDULED'].includes(status)) &&
    !['DRAFT', 'DELETED', 'ARCHIVED', 'DISABLED'].includes(status)
  )
    status = 'PENDING';
  const startsAt = data.startsAt === undefined ? before.startsAt : data.startsAt;
  const expiresAt = data.expiresAt === undefined ? before.expiresAt : data.expiresAt;
  if (startsAt && expiresAt && new Date(startsAt) >= new Date(expiresAt))
    throw new AppError(422, 'INVALID_DATES', 'Expiration must follow activation');
  const updated = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      Array<{ version: number }>
    >`SELECT version FROM "Link" WHERE id=${id} FOR UPDATE`;
    if (!rows[0] || rows[0].version !== before.version)
      throw new AppError(
        409,
        'LINK_CHANGED',
        'This link changed while you were editing it. Reload and retry.',
      );
    const result = await tx.link.update({
      where: { id },
      data: {
        ...fields,
        status,
        version: { increment: 1 },
        ...(status !== before.status ? { previousStatus: before.status } : {}),
        ...(status === 'DELETED' ? { deletedAt: new Date() } : status === 'DRAFT' ? { deletedAt: null } : {}),
        ...(settings?.requireApproval && routingChanged ? { approvedAt: null } : {}),
        ...(password !== undefined
          ? { passwordHash: password ? await argon2.hash(password, { type: argon2.argon2id }) : null }
          : {}),
        ...(tags ? { tags: { deleteMany: {}, create: [...new Set(tags)].map((tagId) => ({ tagId })) } } : {}),
      },
      include: linkInclude,
    });
    await tx.linkRevision.create({
      data: {
        linkId: id,
        actorId: req.apiKeyId ?? req.user.id,
        before: sanitize(exposeLink(before)),
        after: sanitize(exposeLink(result)),
      },
    });
    if (status === 'PENDING') {
      await tx.approvalRequest.updateMany({
        where: { linkId: id, status: 'PENDING' },
        data: { status: 'SUPERSEDED' },
      });
      await tx.approvalRequest.create({ data: { linkId: id, requestedBy: req.apiKeyId ?? req.user.id } });
    }
    return result;
  });
  await invalidateLink(before.domainId, before.code);
  await audit(req, 'link.updated', 'link', id, exposeLink(before), exposeLink(updated));
  await emit(
    req.workspaceId,
    status !== before.status && status === 'DELETED'
      ? 'link.deleted'
      : status !== before.status && status === 'DISABLED'
        ? 'link.disabled'
        : 'link.updated',
    { id, status },
  );
  if (status === 'PENDING')
    await notifyWorkspace(
      req.workspaceId,
      'approvals',
      'Link changes require approval',
      updated.title || updated.code,
    );
  return exposeLink(updated);
}
