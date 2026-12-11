import { createHmac, randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import { UAParser } from 'ua-parser-js';
import type { Request } from 'express';
import { db, Prisma } from '@scalelink/database';
import { effectiveStatus, selectRule, chooseVariant, withUtm, type Rule } from '@scalelink/shared';
import { matchesNetwork } from '@scalelink/shared/outbound';
import { env } from '../config/env.js';
import { countryDatabase } from './geography.js';
import { AppError, hash } from '../lib/core.js';
import { jobs, limit, redis } from '../lib/redis.js';
export async function resolveLink(req: Request) {
  const domain = await db.customDomain.findUnique({
    where: { hostname: new URL(`http://${req.headers.host}`).hostname.toLowerCase() },
    include: { workspace: true },
  });
  if (!domain?.verifiedAt || domain.workspace?.suspendedAt)
    throw new AppError(404, 'NOT_FOUND', 'Link not found');
  const link = await db.link.findUnique({
    where: { domainId_code: { domainId: domain.id, code: req.params.code } },
    include: {
      workspace: { include: { settings: true } },
      rules: { orderBy: { priority: 'asc' } },
      experiments: {
        where: { status: { in: ['RUNNING', 'SCHEDULED'] } },
        include: { variants: { where: { active: true } } },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });
  if (!link) throw new AppError(404, 'NOT_FOUND', domain.errorMessage ?? 'This short link does not exist');
  return link;
}
export async function redirect(req: Request) {
  const link = await resolveLink(req);
  const now = new Date();
  const agent = (req.headers['user-agent'] ?? '').slice(0, 500);
  const parsed = new UAParser(agent).getResult();
  const visitorId = createHmac('sha256', env.VISITOR_HASH_KEY)
    .update(`${now.toISOString().slice(0, 10)}|${req.ip}|${agent}`)
    .digest('hex');
  const visitor = {
    country: countryDatabase
      ? countryDatabase.lookup(req.ip ?? '')
      : env.TRUST_GEO_HEADERS === 'true'
        ? req.get('x-geo-country')?.toUpperCase()
        : undefined,
    region: !countryDatabase && env.TRUST_GEO_HEADERS === 'true' ? req.get('x-geo-region') : undefined,
    device: parsed.device.type ?? 'desktop',
    os: parsed.os.name ?? 'Unknown',
    browser: parsed.browser.name ?? 'Unknown',
    language: req.get('accept-language')?.split(',')[0]?.split(';')[0],
    date: now.toISOString().slice(0, 10),
    time: now.toISOString().slice(11, 16),
    weekday: String(now.getUTCDay()),
    referrer: req.get('referer'),
    query: Object.fromEntries(
      Object.entries(req.query).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    ),
  };
  const qrId = typeof req.query.qr === 'string' ? req.query.qr : undefined;
  const qrCode = qrId
    ? await db.qRCode.findFirst({ where: { id: qrId, linkId: link.id, archived: false } })
    : null;
  const event = {
    id: randomUUID(),
    linkId: link.id,
    workspaceId: link.workspaceId,
    visitorId,
    device: visitor.device,
    os: visitor.os,
    browser: visitor.browser,
    language: visitor.language?.slice(0, 40),
    country: visitor.country?.slice(0, 2),
    region: visitor.region?.slice(0, 100),
    referrer: visitor.referrer
      ? (() => {
          try {
            return new URL(visitor.referrer).hostname;
          } catch {
            return undefined;
          }
        })()
      : undefined,
    bot: /bot|spider|crawler|preview|headless/i.test(agent),
    qrCodeId: qrCode?.id,
    campaignId: link.campaignId,
    utm: link.utm ?? {},
  };
  async function fail(status: number, code: string, message: string): Promise<never> {
    if (req.method === 'GET')
      await db.clickEvent.create({
        data: { ...event, utm: event.utm as Prisma.InputJsonValue, success: false, reason: code },
      });
    throw new AppError(status, code, message);
  }
  if (!(await limit(`redirect:${hash(req.ip ?? 'unknown')}`, 120, 60)).allowed)
    throw new AppError(429, 'RATE_LIMIT', 'Too many requests. Please try again later.');
  if (link.workspace.suspendedAt) return fail(403, 'BLOCKED', 'This workspace is unavailable');
  const status = effectiveStatus(link);
  if (status === 'EXPIRED') return fail(410, 'EXPIRED', 'This link has expired');
  if (status === 'SCHEDULED')
    return fail(425, 'SCHEDULED', `This link becomes available at ${link.startsAt?.toISOString()}`);
  if (status !== 'ACTIVE')
    return fail(
      status === 'QUARANTINED' ? 403 : 404,
      status,
      status === 'QUARANTINED' ? 'This link has been blocked for review' : 'This link is unavailable',
    );
  if (link.workspace.settings?.requireApproval && !link.approvedAt)
    return fail(403, 'PENDING', 'This link is awaiting approval');
  for (const rules of [link, link.workspace.settings]) {
    if (!rules) continue;
    if (rules.blockedCountries.includes(visitor.country ?? ''))
      return fail(403, 'COUNTRY_BLOCKED', 'This link is unavailable in your region');
    if (
      rules.allowedCountries.length &&
      (!visitor.country || !rules.allowedCountries.includes(visitor.country))
    )
      return fail(403, 'COUNTRY_RESTRICTED', 'Your region could not be authorized');
    if (
      matchesNetwork(req.ip ?? '', rules.ipBlocklist) ||
      (rules.ipAllowlist.length && !matchesNetwork(req.ip ?? '', rules.ipAllowlist))
    )
      return fail(403, 'IP_RESTRICTED', 'This link is unavailable from your network');
  }
  if (link.passwordHash) {
    const access = req.cookies[`sl_link_${link.id}`];
    if (!access || (await redis.get(`protected:${hash(access)}`)) !== `${link.id}:${hash(link.passwordHash)}`)
      throw new AppError(401, 'PASSWORD_REQUIRED', 'Enter the password to continue');
  }
  const rule = selectRule(link.rules as unknown as Rule[], visitor);
  let destination =
    rule?.destination ??
    (link.rules.some((r) => r.enabled) ? (link.fallbackUrl ?? link.destination) : link.destination);
  let variantId: string | undefined;
  const exp = link.experiments[0];
  if (!rule && exp && (!exp.startsAt || exp.startsAt <= now) && (!exp.endsAt || exp.endsAt > now)) {
    const stable =
      createHmac('sha256', env.VISITOR_HASH_KEY)
        .update(`${exp.id}|${req.ip}|${agent}`)
        .digest()
        .readUInt32BE(0) % 100;
    const variant = chooseVariant(exp.variants, stable);
    if (variant) {
      destination = variant.destination;
      variantId = variant.id;
    }
  }
  if (link.useUnhealthyFallback && link.healthStatus === 'BROKEN' && link.fallbackUrl)
    destination = link.fallbackUrl;
  const host = new URL(destination).hostname.toLowerCase();
  const blocked = await db.blockedDomain.findMany();
  if (
    [...blocked.map((b) => b.hostname), ...(link.workspace.settings?.prohibitedDomains ?? [])].some(
      (d) => host === d || host.endsWith(`.${d}`),
    )
  )
    return fail(403, 'DESTINATION_BLOCKED', 'This destination is blocked');
  const incomingUtm = Object.fromEntries(
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
      .filter((key) => typeof req.query[key] === 'string')
      .map((key) => [key, String(req.query[key]).slice(0, 200)]),
  );
  destination = withUtm(destination, { ...(link.utm as Record<string, string>), ...incomingUtm });
  const destinationUrl = new URL(destination);
  const actualUtm = Object.fromEntries(
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
      .filter((key) => destinationUrl.searchParams.has(key))
      .map((key) => [key, destinationUrl.searchParams.get(key)!.slice(0, 200)]),
  );
  if (link.preview && req.query.continue !== '1') return { preview: true as const, destination, link };
  // Lock and re-read inside one transaction. A click cap or one-time link cannot be overspent.
  await db
    .$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          clickCount: number;
          maxClicks: number | null;
          oneTime: boolean;
          status: string;
          startsAt: Date | null;
          expiresAt: Date | null;
          version: number;
        }>
      >`SELECT "clickCount","maxClicks","oneTime","status","startsAt","expiresAt",version FROM "Link" WHERE id=${link.id} FOR UPDATE`;
      const current = locked[0];
      if (!current) throw new AppError(404, 'NOT_FOUND', 'Link not found');
      const claimedAt = new Date();
      if (current.expiresAt && current.expiresAt <= claimedAt)
        throw new AppError(410, 'EXPIRED', 'This link has expired');
      if (current.startsAt && current.startsAt > claimedAt)
        throw new AppError(425, 'SCHEDULED', 'This link is not active yet');
      if (!['ACTIVE', 'SCHEDULED'].includes(current.status))
        throw new AppError(403, 'UNAVAILABLE', 'This link is unavailable');
      await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${link.workspaceId} FOR SHARE`;
      await tx.$queryRaw`SELECT "workspaceId" FROM "WorkspaceSettings" WHERE "workspaceId"=${link.workspaceId} FOR SHARE`;
      const currentWorkspace = await tx.workspace.findUniqueOrThrow({
        where: { id: link.workspaceId },
        include: { settings: true },
      });
      if (currentWorkspace.suspendedAt || (currentWorkspace.settings?.requireApproval && !link.approvedAt))
        throw new AppError(403, 'BLOCKED', 'This link is unavailable');
      const restrictions = currentWorkspace.settings;
      if (
        restrictions &&
        (restrictions.blockedCountries.includes(visitor.country ?? '') ||
          (restrictions.allowedCountries.length &&
            (!visitor.country || !restrictions.allowedCountries.includes(visitor.country))) ||
          matchesNetwork(req.ip ?? '', restrictions.ipBlocklist) ||
          (restrictions.ipAllowlist.length && !matchesNetwork(req.ip ?? '', restrictions.ipAllowlist)) ||
          restrictions.prohibitedDomains.some((d) => host === d || host.endsWith(`.${d}`)))
      )
        throw new AppError(403, 'BLOCKED', 'This destination is restricted');
      if (
        (current.oneTime && current.clickCount >= 1) ||
        (current.maxClicks !== null && current.clickCount >= current.maxClicks)
      )
        throw new AppError(410, 'CLICK_LIMIT', 'This link has reached its click limit');
      if (current.version !== link.version)
        throw new AppError(409, 'LINK_CHANGED', 'This link changed. Please try again.');
      if (req.method === 'HEAD') return;
      await tx.link.update({ where: { id: link.id }, data: { clickCount: { increment: 1 } } });
      await tx.clickEvent.create({
        data: { ...event, success: true, destination, ruleId: rule?.id, variantId, utm: actualUtm },
      });
    })
    .catch(async (error: unknown) => {
      if (req.method === 'GET' && error instanceof AppError && error.code !== 'NOT_FOUND')
        await db.clickEvent.create({
          data: { ...event, utm: link.utm as Prisma.InputJsonValue, success: false, reason: error.code },
        });
      throw error;
    });
  if (req.method === 'HEAD') return { preview: false as const, destination, link };
  // Events are already durable. The worker sweeps unprocessed events if Redis delivery is interrupted.
  await jobs.add('click', { id: event.id }, { jobId: `click-${event.id}` }).catch(() => undefined);
  if (link.conversionTracking) {
    const target = new URL(destination);
    target.searchParams.set('sl_click', event.id);
    destination = target.toString();
  }
  return { preview: false as const, destination, link };
}
export async function unlock(req: Request, password: string) {
  const link = await resolveLink(req);
  if (!link.passwordHash || !(await argon2.verify(link.passwordHash, password)))
    throw new AppError(401, 'INVALID_PASSWORD', 'Incorrect link password');
  return { linkId: link.id, passwordHash: link.passwordHash };
}
