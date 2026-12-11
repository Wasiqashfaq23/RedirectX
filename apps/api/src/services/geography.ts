import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import ipaddr from 'ipaddr.js';
import { publicAddress } from '@scalelink/shared/outbound';

type Range = { start: bigint; end: bigint; country: string };
function address(value: string) {
  let ip = ipaddr.parse(value);
  if (ip.kind() === 'ipv6' && (ip as ipaddr.IPv6).isIPv4MappedAddress())
    ip = (ip as ipaddr.IPv6).toIPv4Address();
  return { family: ip.kind(), value: ip.toByteArray().reduce((n, byte) => (n << 8n) + BigInt(byte), 0n) };
}
/** Offline DB-IP Lite CSV ranges. No network requests or raw-IP persistence. */
export class CountryDatabase {
  private ranges: Record<string, Range[]> = { ipv4: [], ipv6: [] };
  constructor(csv: string) {
    for (const row of csv.trim().split(/\r?\n/)) {
      const [first, last, country] = row.split(',').map((v) => v.replace(/^"|"$/g, ''));
      if (!first || !last || !/^[A-Z]{2}$/.test(country ?? ''))
        throw new Error('Invalid country database row');
      const start = address(first),
        end = address(last);
      const list = this.ranges[start.family];
      if (
        start.family !== end.family ||
        start.value > end.value ||
        (list.length && list[list.length - 1].end >= start.value)
      )
        throw new Error('Country database ranges must be ordered and disjoint');
      list.push({ start: start.value, end: end.value, country });
    }
  }
  lookup(ip: string): string | undefined {
    if (!publicAddress(ip)) return undefined;
    const parsed = address(ip),
      list = this.ranges[parsed.family];
    let low = 0,
      high = list.length - 1;
    while (low <= high) {
      const mid = (low + high) >>> 1,
        range = list[mid];
      if (parsed.value < range.start) high = mid - 1;
      else if (parsed.value > range.end) low = mid + 1;
      else return range.country === 'ZZ' ? undefined : range.country;
    }
    return undefined;
  }
}
const path = process.env.GEO_COUNTRY_DB || 'data/geo/country.csv.gz';
// Explicitly configured missing/corrupt files fail startup rather than silently claiming coverage.
if (process.env.GEO_COUNTRY_DB && !existsSync(path))
  throw new Error('Configured country database is missing');
export const countryDatabase = existsSync(path)
  ? new CountryDatabase(
      path.endsWith('.gz') ? gunzipSync(readFileSync(path)).toString() : readFileSync(path, 'utf8'),
    )
  : undefined;
