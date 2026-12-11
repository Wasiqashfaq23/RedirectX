import { db, Prisma } from './index.js';
import { z } from 'zod';
export const analyticsFilter = z
  .object({
    from: z.coerce.date().default(() => new Date(Date.now() - 30 * 86400000)),
    to: z.coerce.date().default(() => new Date()),
    interval: z.enum(['hour', 'day', 'week', 'month']).default('day'),
    linkId: z.string().optional(),
    campaignId: z.string().optional(),
    qrCodeId: z.string().optional(),
    experimentId: z.string().optional(),
  })
  .refine(
    (d) => d.from < d.to && d.to.getTime() - d.from.getTime() <= 731 * 86400000,
    'Choose a date range up to two years',
  );
export type AnalyticsFilter = z.infer<typeof analyticsFilter>;
export async function analytics(workspaceId: string, filter: AnalyticsFilter) {
  const variants = filter.experimentId
    ? await db.experimentVariant.findMany({
        where: { experimentId: filter.experimentId, experiment: { link: { workspaceId } } },
        select: { id: true },
      })
    : [];
  const scope = Prisma.sql`"workspaceId"=${workspaceId} ${filter.linkId ? Prisma.sql`AND "linkId"=${filter.linkId}` : Prisma.empty} ${filter.campaignId ? Prisma.sql`AND "campaignId"=${filter.campaignId}` : Prisma.empty} ${filter.qrCodeId ? Prisma.sql`AND "qrCodeId"=${filter.qrCodeId}` : Prisma.empty} ${filter.experimentId ? (variants.length ? Prisma.sql`AND "variantId" IN (${Prisma.join(variants.map((v) => v.id))})` : Prisma.sql`AND FALSE`) : Prisma.empty}`;
  const period = Prisma.sql`${scope} AND "createdAt">=${filter.from} AND "createdAt"<${filter.to}`;
  const previousFrom = new Date(filter.from.getTime() - (filter.to.getTime() - filter.from.getTime()));
  type Counts = { clicks: number; uniqueVisitors: number; failures: number; bots: number; qrClicks: number };
  const counts = await db.$queryRaw<Counts[]>(
    Prisma.sql`SELECT COUNT(*) FILTER (WHERE success)::int AS clicks, COUNT(DISTINCT "visitorId") FILTER (WHERE success)::int AS "uniqueVisitors",COUNT(*) FILTER (WHERE NOT success)::int AS failures,COUNT(*) FILTER (WHERE bot)::int AS bots,COUNT(*) FILTER (WHERE "qrCodeId" IS NOT NULL AND success)::int AS "qrClicks" FROM "ClickEvent" WHERE ${period}`,
  );
  const previous = await db.$queryRaw<Array<{ clicks: number }>>(
    Prisma.sql`SELECT COUNT(*) FILTER (WHERE success)::int AS clicks FROM "ClickEvent" WHERE ${scope} AND "createdAt">=${previousFrom} AND "createdAt"<${filter.from}`,
  );
  const series = await db.$queryRaw<Array<{ date: Date; clicks: number; visitors: number }>>(
    Prisma.sql`WITH buckets AS (SELECT generate_series(date_trunc(${filter.interval},${filter.from}::timestamp),date_trunc(${filter.interval},${filter.to}::timestamp - interval '1 millisecond'),('1 ' || ${filter.interval})::interval) AS date), counts AS (SELECT date_trunc(${filter.interval},"createdAt") AS date,COUNT(*) FILTER (WHERE success)::int AS clicks,COUNT(DISTINCT "visitorId") FILTER (WHERE success)::int AS visitors FROM "ClickEvent" WHERE ${period} GROUP BY 1) SELECT buckets.date,COALESCE(counts.clicks,0)::int AS clicks,COALESCE(counts.visitors,0)::int AS visitors FROM buckets LEFT JOIN counts USING(date) ORDER BY buckets.date`,
  );

  const breakdowns: Record<string, { name: string; count: number }[]> = {};
  // Name lookups keep IDs out of charts; empty values get an honest label instead of "Unknown".
  const named: Record<string, [string, string]> = {
    ruleId: ['(SELECT name FROM "RedirectRule" x WHERE x.id="ruleId")', 'Default destination (no rule)'],
    variantId: ['(SELECT name FROM "ExperimentVariant" x WHERE x.id="variantId")', 'No experiment'],
    campaignId: ['(SELECT name FROM "Campaign" x WHERE x.id="campaignId")', 'No campaign'],
    qrCodeId: ['(SELECT title FROM "QRCode" x WHERE x.id="qrCodeId")', 'Not via QR code'],
    referrer: ['"referrer"', 'Direct'],
  };
  for (const field of [
    'country',
    'region',
    'device',
    'os',
    'browser',
    'referrer',
    'ruleId',
    'variantId',
    'destination',
    'campaignId',
    'qrCodeId',
  ] as const) {
    const [expression, fallback] = named[field] ?? [`"${field}"`, 'Unknown'];
    breakdowns[field] = await db.$queryRaw(
      Prisma.sql`SELECT COALESCE(${Prisma.raw(expression)},${fallback}) AS name,COUNT(*)::int AS count FROM "ClickEvent" WHERE ${period} AND success GROUP BY 1 ORDER BY count DESC LIMIT 20`,
    );
  }
  for (const field of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    breakdowns[field] = await db.$queryRaw(
      Prisma.sql`SELECT COALESCE(utm->>${field},'Not set') AS name,COUNT(*)::int AS count FROM "ClickEvent" WHERE ${period} AND success GROUP BY 1 ORDER BY count DESC LIMIT 20`,
    );
  }
  const top = await db.$queryRaw<Array<{ id: string; clicks: number }>>(
    Prisma.sql`SELECT "linkId" AS id,COUNT(*)::int AS clicks FROM "ClickEvent" WHERE ${period} AND success GROUP BY "linkId" ORDER BY clicks DESC LIMIT 10`,
  );
  const topLinks = await db.link.findMany({
    where: { id: { in: top.map((x) => x.id) }, workspaceId },
    select: { id: true, title: true, code: true, destination: true },
  });
  const conversionWhere: Prisma.ConversionEventWhereInput = {
    workspaceId,
    createdAt: { gte: filter.from, lt: filter.to },
    ...(filter.linkId ? { linkId: filter.linkId } : {}),
    ...(filter.campaignId ? { link: { campaignId: filter.campaignId } } : {}),
    ...(filter.experimentId ? { variantId: { in: variants.map((v) => v.id) } } : {}),
  };
  const conversions = filter.qrCodeId
    ? null
    : await db.conversionEvent.aggregate({ where: conversionWhere, _count: true, _sum: { value: true } });
  const current = counts[0]!;
  const prev = previous[0]?.clicks ?? 0;
  return {
    ...current,
    repeatVisits: Math.max(0, current.clicks - current.uniqueVisitors),
    previousClicks: prev,
    growth: prev ? ((current.clicks - prev) / prev) * 100 : null,
    series,
    breakdowns,
    topLinks: top.map((t) => ({ ...topLinks.find((l) => l.id === t.id), clicks: t.clicks })),
    conversions: conversions
      ? { count: conversions._count, value: Number(conversions._sum.value ?? 0) }
      : null,
    estimateNote:
      'Unique visitors use daily pseudonymous identifiers; geography is approximate and unavailable without a trusted geographic source.',
    from: filter.from,
    to: filter.to,
  };
}
