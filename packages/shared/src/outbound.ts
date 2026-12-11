import { lookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import ipaddr from 'ipaddr.js';
export function publicAddress(address: string): boolean {
  try {
    let ip = ipaddr.parse(address);
    if (ip.kind() === 'ipv6' && (ip as ipaddr.IPv6).isIPv4MappedAddress())
      ip = (ip as ipaddr.IPv6).toIPv4Address();
    return ip.range() === 'unicast';
  } catch {
    return false;
  }
}
export function matchesNetwork(address: string, networks: string[]): boolean {
  try {
    let ip = ipaddr.parse(address);
    if (ip.kind() === 'ipv6' && (ip as ipaddr.IPv6).isIPv4MappedAddress())
      ip = (ip as ipaddr.IPv6).toIPv4Address();
    return networks.some((n) => {
      try {
        const [range, bits] = n.includes('/')
          ? ipaddr.parseCIDR(n)
          : ([ipaddr.parse(n), ipaddr.parse(n).kind() === 'ipv4' ? 32 : 128] as [
              ipaddr.IPv4 | ipaddr.IPv6,
              number,
            ]);
        return (
          ip.kind() === range.kind() &&
          (ip.kind() === 'ipv4'
            ? (ip as ipaddr.IPv4).match(range as ipaddr.IPv4, bits)
            : (ip as ipaddr.IPv6).match(range as ipaddr.IPv6, bits))
        );
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}
export async function safeRequest(
  input: string,
  options: {
    method?: 'GET' | 'POST' | 'HEAD';
    body?: string;
    headers?: Record<string, string>;
    maxRedirects?: number;
    timeoutMs?: number;
    maxBytes?: number;
  } = {},
) {
  let url = new URL(input);
  const visited = new Set<string>();
  const started = Date.now();
  const timeoutMs = options.timeoutMs ?? 10000;
  let method = options.method ?? 'GET';
  let body = options.body;
  for (let hop = 0; hop <= (options.maxRedirects ?? 5); hop++) {
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      (url.port && !['80', '443'].includes(url.port))
    )
      throw new Error('URL_SCHEME_OR_PORT_BLOCKED');
    if (visited.has(url.href)) throw new Error('REDIRECT_LOOP');
    visited.add(url.href);
    const hostname = url.hostname.replace(/^\[|\]$/g, '');
    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    )
      throw new Error('PRIVATE_HOST_BLOCKED');
    const remaining = () => Math.max(1, timeoutMs - (Date.now() - started));
    if (Date.now() - started >= timeoutMs) throw new Error('REQUEST_TIMEOUT');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const addresses = await Promise.race([
      lookup(hostname, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('DNS_TIMEOUT')), remaining());
      }),
    ]).finally(() => {
      if (timer) clearTimeout(timer);
    });
    if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
      throw new Error('PRIVATE_ADDRESS_BLOCKED');
    const pinned = addresses[0]!;
    const result = await new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }>(
      (resolve, reject) => {
        const request = (url.protocol === 'https:' ? https : http).request(
          url,
          {
            method,
            headers: {
              'User-Agent': 'ScaleLink/2.0',
              ...options.headers,
              ...(body ? { 'Content-Length': String(Buffer.byteLength(body)) } : {}),
            },
            // Connect only to the address validated above (prevents DNS rebinding). Node's
            // happy-eyeballs connect asks with { all: true } and expects an array.
            lookup: ((_host: string, opts: { all?: boolean }, callback: (...args: unknown[]) => void) => {
              if (opts?.all) callback(null, [{ address: pinned.address, family: pinned.family }]);
              else callback(null, pinned.address, pinned.family);
            }) as unknown as http.RequestOptions['lookup'],
          },
          (response) => {
            let bytes = 0;
            const chunks: Buffer[] = [];
            response.on('data', (chunk: Buffer) => {
              bytes += chunk.length;
              if (bytes > (options.maxBytes ?? 65536)) {
                request.destroy(new Error('RESPONSE_TOO_LARGE'));
                return;
              }
              chunks.push(chunk);
            });
            response.on('end', () =>
              resolve({
                status: response.statusCode ?? 0,
                headers: response.headers,
                body: Buffer.concat(chunks).toString('utf8'),
              }),
            );
            response.on('error', reject);
          },
        );
        const deadline = setTimeout(() => request.destroy(new Error('REQUEST_TIMEOUT')), remaining());
        request.on('close', () => clearTimeout(deadline));
        request.on('error', reject);
        if (body) request.write(body);
        request.end();
      },
    );
    if ([301, 302, 303, 307, 308].includes(result.status) && result.headers.location) {
      if (method === 'POST') throw new Error('WEBHOOK_REDIRECT_BLOCKED');
      url = new URL(result.headers.location, url);
      if (result.status === 303) {
        method = 'GET';
        body = undefined;
      }
      continue;
    }
    return { ...result, url: url.href, latencyMs: Date.now() - started };
  }
  throw new Error('TOO_MANY_REDIRECTS');
}
