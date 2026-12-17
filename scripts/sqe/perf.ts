import { writeFileSync, mkdirSync } from 'node:fs';
import http from 'node:http';
import { createClient, password } from '../../tests/helpers.js';

mkdirSync('test-results/perf', { recursive: true });

type Sample = { ms: number; status: number };
type Metric = {
  id: string;
  title: string;
  scenario: string;
  requests: number;
  concurrency: number;
  durationSec: number;
  rps: number;
  errorRatePct: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  statusCounts: Record<string, number>;
  threshold: string;
  status: 'PASS' | 'FAIL';
  notes?: string;
};
const metrics: Metric[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const QUICK = process.env.PERF_QUICK === '1';
// The redirect service enforces a hard 120 requests/minute/IP anti-abuse limit. To measure the
// application path rather than one loopback address's quota, requests rotate across distinct
// 127.x.y.z loopback source addresses; each address stays far below 120/min.
const IP_POOL = Array.from({ length: 180 }, (_, i) => `127.0.20.${(i % 250) + 1}`).filter(
  (v, i, a) => a.indexOf(v) === i,
);
let ipCursor = 0;
const agentFor = (ip: string) => {
  const key = `agent:${ip}`;
  let agent = agents.get(key);
  if (!agent) {
    agent = new http.Agent({ keepAlive: true, maxSockets: 2, localAddress: ip });
    agents.set(key, agent);
  }
  return agent;
};
const agents = new Map<string, http.Agent>();
function redirectHit(code: string, ip?: string): Promise<Sample> {
  const localAddress = ip ?? IP_POOL[ipCursor++ % IP_POOL.length];
  return new Promise((resolve) => {
    const t0 = performance.now();
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 4000,
        path: `/${code}`,
        method: 'GET',
        localAddress,
        agent: agentFor(localAddress),
        headers: { Host: 'localhost:4000', 'User-Agent': 'SQE-Perf/1.0' },
      },
      (res) => {
        res.resume();
        res.on('end', () => resolve({ status: res.statusCode ?? 0, ms: performance.now() - t0 }));
      },
    );
    req.on('error', () => resolve({ status: 0, ms: performance.now() - t0 }));
    req.end();
  });
}
const percentile = (values: number[], p: number) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
};
const summarize = (samples: Sample[], okStatuses: number[]) => {
  const times = samples.map((s) => s.ms);
  const errors = samples.filter((s) => !okStatuses.includes(s.status)).length;
  const statusCounts: Record<string, number> = {};
  for (const s of samples) statusCounts[String(s.status)] = (statusCounts[String(s.status)] ?? 0) + 1;
  return {
    p50: +percentile(times, 50).toFixed(2),
    p95: +percentile(times, 95).toFixed(2),
    p99: +percentile(times, 99).toFixed(2),
    max: +(times.length ? Math.max(...times) : 0).toFixed(2),
    errorRatePct: samples.length ? +((errors / samples.length) * 100).toFixed(3) : 100,
    statusCounts,
  };
};
async function timed(fn: () => Promise<number>): Promise<Sample> {
  const t0 = performance.now();
  const status = await fn();
  return { ms: performance.now() - t0, status };
}

function push(
  id: string,
  title: string,
  scenario: string,
  samples: Sample[],
  okStatuses: number[],
  concurrency: number,
  durationSec: number,
  threshold: string,
  check: (m: Omit<Metric, 'status' | 'id' | 'title' | 'scenario' | 'threshold'>) => boolean,
  notes?: string,
) {
  const s = summarize(samples, okStatuses);
  const base = {
    id,
    title,
    scenario,
    requests: samples.length,
    concurrency,
    durationSec,
    rps: +(samples.length / Math.max(durationSec, 0.001)).toFixed(1),
    ...s,
    threshold,
  };
  metrics.push({ ...base, status: check(base) ? 'PASS' : 'FAIL', ...(notes ? { notes } : {}) });
  console.log(`${check(base) ? 'PASS' : 'FAIL'} ${id} ${title} n=${samples.length} rps=${base.rps} p95=${s.p95}ms p99=${s.p99}ms err=${s.errorRatePct}% statuses=${JSON.stringify(s.statusCounts)}`);
}

const owner = await createClient('sqe-perf');
const destination = 'https://example.com/sqe-performance';
try {
  const created = await owner.call('/links', 'POST', { destination, title: 'SQE Perf Redirect' });
  if (created.status !== 201) throw new Error(`link create ${created.status}`);
  const code = created.result.data.code as string;
  const hit = () => redirectHit(code);

  for (let i = 0; i < 20; i++) await hit();

  const seq: Sample[] = [];
  for (let i = 0; i < 150; i++) seq.push(await hit());
  push(
    'PERF-REDIR-SEQ',
    'Redirect sequential baseline',
    '150 sequential GET /{code} with redirect:manual',
    seq,
    [302],
    1,
    +(seq.reduce((a, s) => a + s.ms, 0) / 1000).toFixed(2),
    'Informational baseline (no threshold)',
    () => true,
  );

  const loadSamples: Sample[] = [];
  {
    const durationMs = QUICK ? 3_000 : 20_000;
    const concurrency = QUICK ? 10 : 50;
    const started = performance.now();
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        while (performance.now() - started < durationMs) loadSamples.push(await hit());
      }),
    );
  }
  push(
    'PERF-REDIR-LOAD',
    'Redirect latency at 50 concurrent closed-loop workers (20s)',
    '50 concurrent workers issuing GET /{code} for 20s',
    loadSamples,
    [302],
    50,
    +(QUICK ? 3 : 20).toFixed(0),
    'p95 <= 100 ms, p99 <= 250 ms, error rate < 1%',
    (m) => m.p95 <= 100 && m.p99 <= 250 && m.errorRatePct < 1,
    'Closed-loop load from one host against the local dev stack (tsx dev server, Postgres/Redis containers, geo lookup), rotating loopback source IPs to spread the per-IP redirect anti-abuse quota.',
  );

  const pacedSamples: Sample[] = [];
  const targetRps = QUICK ? 20 : 150;
  const pacedDurationMs = QUICK ? 4_000 : 60_000;
  {
    const durationMs = pacedDurationMs;
    const started = performance.now();
    const total = (durationMs / 1000) * targetRps;
    let nextIndex = 0;
    const workers = Array.from({ length: QUICK ? 8 : 40 }, async () => {
      while (true) {
        const my = nextIndex++;
        if (my >= total || performance.now() - started >= durationMs) return;
        const scheduled = started + (my * 1000) / targetRps;
        const wait = scheduled - performance.now();
        if (wait > 0) await sleep(wait);
        pacedSamples.push(await hit());
      }
    });
    await Promise.all(workers);
  }
  push(
    'PERF-REDIR-SUSTAINED',
    'Redirect sustained throughput 60s (150 rps paced target)',
    'Paced 150 rps for 60s with up to 40 workers, checking 5xx and completion',
    pacedSamples,
    [302],
    QUICK ? 8 : 40,
    QUICK ? 4 : 60,
    '>= 100 redirects/s sustained for 60 s without 5xx',
    (m) => m.rps >= 100 && m.errorRatePct === 0,
    `Target pace ${targetRps} rps for ${pacedDurationMs / 1000}s; completed ${pacedSamples.length} requests.`,
  );

  const limitSamples: Sample[] = [];
  {
    const freshIp = '127.0.99.1';
    for (let i = 0; i < 125; i++) limitSamples.push(await redirectHit(code, freshIp));
  }
  push(
    'PERF-REDIR-LIMIT',
    'Redirect anti-abuse limit allows 120/minute then returns 429 from one IP',
    '125 sequential requests from a fresh loopback address within one minute',
    limitSamples,
    [302],
    1,
    +(limitSamples.reduce((a, s) => a + s.ms, 0) / 1000).toFixed(2),
    'First 120 requests return 302; subsequent requests return 429',
    (m) =>
      m.statusCounts['302'] === 120 && m.statusCounts['429'] === 5 && Object.keys(m.statusCounts).length === 2,
    'Documents the hard-coded anti-abuse quota (120 req/min/IP) that caps single-IP throughput at 2 rps; production deployments need trusted proxy/CDN handling so limits apply per real client.',
  );

  const listSamples: Sample[] = [];
  {
    const started = performance.now();
    await Promise.all(
      Array.from({ length: 20 }, async () => {
        while (performance.now() - started < (QUICK ? 3000 : 10_000)) {
          listSamples.push(
            await timed(async () => {
              const r = await owner.call('/links?limit=50');
              return r.status;
            }),
          );
        }
      }),
    );
  }
  push(
    'PERF-API-READ',
    'Authenticated link list latency at 20 concurrent workers (10s)',
    '20 concurrent GET /api/v1/links?limit=50 for 10s',
    listSamples,
    [200],
    20,
    QUICK ? 3 : 10,
    'p95 <= 300 ms, error rate < 1%',
    (m) => m.p95 <= 300 && m.errorRatePct < 1,
  );

  const createSamples: Sample[] = [];
  {
    const started = performance.now();
    let seqNo = 0;
    await Promise.all(
      Array.from({ length: 20 }, async () => {
        while (performance.now() - started < (QUICK ? 3000 : 10_000)) {
          seqNo += 1;
          createSamples.push(
            await timed(async () => {
              const r = await owner.call('/links', 'POST', {
                destination,
                title: `PERF create ${seqNo}`,
              });
              return r.status;
            }),
          );
        }
      }),
    );
  }
  push(
    'PERF-API-CREATE',
    'Authenticated link creation latency at 20 concurrent workers (10s)',
    '20 concurrent POST /api/v1/links for 10s',
    createSamples,
    [201],
    20,
    QUICK ? 3 : 10,
    'p95 <= 500 ms, error rate < 1%',
    (m) => m.p95 <= 500 && m.errorRatePct < 1,
  );
} finally {
  try {
    await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
  } catch {
    /* best-effort cleanup */
  }
  for (const agent of agents.values()) agent.destroy();
  writeFileSync(
    'test-results/perf/results.json',
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        environment: {
          node: process.version,
          host: 'local dev workspace (single host)',
          api: 'apps/api via tsx watch (dev server)',
          datastores: 'PostgreSQL 17 and Redis 7.4 in Docker, worker native process',
          note: 'Loopback client and server share one machine; results are not production capacity estimates.',
        },
        metrics,
      },
      null,
      2,
    ),
  );
  const failed = metrics.filter((m) => m.status === 'FAIL');
  console.log(JSON.stringify({ PASS: metrics.length - failed.length, FAIL: failed.length }));
  if (failed.length) process.exitCode = 1;
}
