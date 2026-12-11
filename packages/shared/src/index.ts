import ipaddr from 'ipaddr.js';
export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';
export const roleRank: Record<WorkspaceRole, number> = { OWNER: 4, ADMIN: 3, EDITOR: 2, VIEWER: 1 };
export const statuses = [
  'DRAFT',
  'PENDING',
  'REJECTED',
  'SCHEDULED',
  'ACTIVE',
  'DISABLED',
  'EXPIRED',
  'ARCHIVED',
  'QUARANTINED',
  'DELETED',
] as const;
export type Status = (typeof statuses)[number];
export const reservedCodes = new Set([
  'api',
  'docs',
  '_scalelink',
  'health',
  'assets',
  'favicon.ico',
  'robots.txt',
  'login',
  'register',
  'app',
  'admin',
  'preview',
  'abuse',
  'features',
  'help',
  'privacy',
  'terms',
  'forgot-password',
  'reset-password',
  'verify-email',
  'invitation',
  'shared',
  'two-factor',
]);
export const webhookEvents = [
  'link.created',
  'link.updated',
  'link.deleted',
  'link.expired',
  'link.disabled',
  'link.threshold',
  'destination.unhealthy',
  'destination.recovered',
  'campaign.started',
  'campaign.ended',
  'abuse.received',
  'link.quarantined',
] as const;
export type Operator = 'eq' | 'neq' | 'contains' | 'not_contains' | 'gt' | 'lt' | 'in' | 'not_in';
export type Condition = { field: string; operator: Operator; value: string | string[] };
export type ConditionGroup = { mode: 'AND' | 'OR'; conditions: Condition[]; groups?: ConditionGroup[] };
export type Rule = {
  id: string;
  priority: number;
  enabled: boolean;
  destination: string;
  conditions: ConditionGroup;
};
export type Visitor = {
  country?: string;
  region?: string;
  device?: string;
  os?: string;
  browser?: string;
  language?: string;
  date?: string;
  time?: string;
  weekday?: string;
  referrer?: string;
  query?: Record<string, string>;
};
export function matches(condition: Condition, visitor: Visitor): boolean {
  const actual = condition.field.startsWith('query.')
    ? visitor.query?.[condition.field.slice(6)]
    : visitor[condition.field as keyof Omit<Visitor, 'query'>];
  // Unknown attributes never satisfy even negative operators.
  if (actual === undefined || actual === null || actual === '') return false;
  const a = actual.toLowerCase();
  const values = (Array.isArray(condition.value) ? condition.value : [condition.value]).map((x) =>
    x.toLowerCase(),
  );
  const b = values[0] ?? '';
  switch (condition.operator) {
    case 'eq':
      return a === b;
    case 'neq':
      return a !== b;
    case 'contains':
      return a.includes(b);
    case 'not_contains':
      return !a.includes(b);
    case 'in':
      return values.includes(a);
    case 'not_in':
      return !values.includes(a);
    case 'gt':
      return Number.isFinite(Number(a)) && Number.isFinite(Number(b)) ? Number(a) > Number(b) : a > b;
    case 'lt':
      return Number.isFinite(Number(a)) && Number.isFinite(Number(b)) ? Number(a) < Number(b) : a < b;
  }
}
export function matchGroup(group: ConditionGroup, visitor: Visitor): boolean {
  const results = [
    ...group.conditions.map((c) => matches(c, visitor)),
    ...(group.groups ?? []).map((g) => matchGroup(g, visitor)),
  ];
  return results.length > 0 && (group.mode === 'AND' ? results.every(Boolean) : results.some(Boolean));
}
export function selectRule(rules: Rule[], visitor: Visitor): Rule | undefined {
  return [...rules]
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    .find((r) => r.enabled && matchGroup(r.conditions, visitor));
}
export function chooseVariant<T extends { id: string; weight: number }>(
  variants: T[],
  bucket: number,
): T | undefined {
  if (variants.reduce((n, v) => n + v.weight, 0) !== 100) return undefined;
  let sum = 0;
  return variants.find((v) => {
    sum += v.weight;
    return bucket < sum;
  });
}
export function withUtm(destination: string, utm: Record<string, string>): string {
  const url = new URL(destination);
  for (const [key, value] of Object.entries(utm))
    if (value && ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].includes(key))
      url.searchParams.set(key, value);
  return url.toString();
}
export function effectiveStatus(
  link: { status: Status; startsAt?: Date | string | null; expiresAt?: Date | string | null },
  now = new Date(),
): Status {
  if (!['ACTIVE', 'SCHEDULED', 'EXPIRED'].includes(link.status)) return link.status;
  if (link.expiresAt && new Date(link.expiresAt) <= now) return 'EXPIRED';
  if (link.startsAt && new Date(link.startsAt) > now) return 'SCHEDULED';
  return link.status === 'EXPIRED' ? 'EXPIRED' : 'ACTIVE';
}
const transitions: Record<Status, Status[]> = {
  DRAFT: ['PENDING', 'ACTIVE', 'SCHEDULED', 'ARCHIVED', 'DELETED'],
  PENDING: ['DRAFT', 'ACTIVE', 'REJECTED', 'DELETED'],
  REJECTED: ['DRAFT', 'PENDING', 'ARCHIVED', 'DELETED'],
  ACTIVE: ['DISABLED', 'ARCHIVED', 'DELETED', 'QUARANTINED', 'PENDING', 'SCHEDULED'],
  SCHEDULED: ['ACTIVE', 'DISABLED', 'ARCHIVED', 'DELETED', 'PENDING', 'QUARANTINED'],
  DISABLED: ['ACTIVE', 'SCHEDULED', 'ARCHIVED', 'DELETED', 'PENDING', 'QUARANTINED'],
  EXPIRED: ['ACTIVE', 'ARCHIVED', 'DELETED', 'PENDING'],
  ARCHIVED: ['DRAFT', 'ACTIVE', 'DELETED', 'PENDING'],
  QUARANTINED: ['DRAFT', 'PENDING', 'DELETED'],
  DELETED: ['DRAFT'],
};
export function canTransition(from: Status, to: Status): boolean {
  return from === to || transitions[from].includes(to);
}
export function csv(rows: Record<string, unknown>[]): string {
  const keys = [...new Set(rows.flatMap(Object.keys))];
  const cell = (value: unknown) => {
    let s = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [keys.map(cell).join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\r\n');
}

export function validNetwork(value: string): boolean {
  try {
    if (value.includes('/')) ipaddr.parseCIDR(value);
    else ipaddr.parse(value);
    return true;
  } catch {
    return false;
  }
}
export function validRasterDataUrl(value: string): boolean {
  try {
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
    if (!match) return false;
    const raw = atob(match[2]);
    const b = (i: number) => raw.charCodeAt(i);
    const be32 = (i: number) => b(i) * 16777216 + b(i + 1) * 65536 + b(i + 2) * 256 + b(i + 3);
    const sized = (w: number, h: number) => w > 0 && h > 0 && w <= 2048 && h <= 2048;
    if (match[1] === 'png')
      return (
        raw.length >= 24 &&
        raw.slice(0, 8) === '\x89PNG\r\n\x1a\n' &&
        raw.slice(12, 16) === 'IHDR' &&
        sized(be32(16), be32(20))
      );
    if (match[1] === 'jpeg') {
      if (b(0) !== 255 || b(1) !== 216) return false;
      for (let i = 2; i + 8 < raw.length; ) {
        if (b(i) !== 255) {
          i++;
          continue;
        }
        const marker = b(i + 1);
        if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker))
          return sized(b(i + 7) * 256 + b(i + 8), b(i + 5) * 256 + b(i + 6));
        const length = b(i + 2) * 256 + b(i + 3);
        if (length < 2) return false;
        i += length + 2;
      }
      return false;
    }
    if (raw.length < 30 || raw.slice(0, 4) !== 'RIFF' || raw.slice(8, 12) !== 'WEBP') return false;
    const kind = raw.slice(12, 16);
    if (kind === 'VP8X')
      return sized(1 + b(24) + b(25) * 256 + b(26) * 65536, 1 + b(27) + b(28) * 256 + b(29) * 65536);
    if (kind === 'VP8L' && b(20) === 47)
      return sized(
        1 + ((b(21) | (b(22) << 8)) & 16383),
        1 + (((b(22) >> 6) | (b(23) << 2) | (b(24) << 10)) & 16383),
      );
    return (
      kind === 'VP8 ' &&
      raw.slice(23, 26) === '\x9d\x01\x2a' &&
      sized((b(26) | (b(27) << 8)) & 16383, (b(28) | (b(29) << 8)) & 16383)
    );
  } catch {
    return false;
  }
}
export function contrastRatio(a: string, b: string): number {
  const luminance = (color: string) => {
    const channels = [1, 3, 5]
      .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
