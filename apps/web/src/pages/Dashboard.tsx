import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useData } from '../hooks/data';
import { usePermission } from '../hooks/permissions';
import { PageHeader, Loading, ErrorState, Empty } from '../components/common';
import { Button } from '../components/ui/button';
import type { Analytics } from '../types';
import { formatDate } from '../lib/utils';

const breakdowns = [
  ['country', 'Country · IP estimate'],
  ['device', 'Devices'],
  ['browser', 'Browsers'],
] as const;

function TrafficChart({ data, compact = true }: { data: Analytics; compact?: boolean }) {
  const hasTraffic = data.series.length > 0 && data.series.some((point) => point.clicks > 0);
  return (
    <section className="mt-8 border-t border-border pt-6" aria-labelledby="traffic-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="traffic-title" className="m-0 text-lg font-semibold tracking-tight text-foreground">
          Traffic over time
        </h2>
        <span className="text-sm text-muted">Successful redirects</span>
      </div>
      {hasTraffic ? (
        <div className="h-64 w-full min-w-0" role="img" aria-label={`Traffic trend: ${data.clicks} total clicks`}>
          <ResponsiveContainer>
            <AreaChart data={data.series} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="2 5" />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatDate(value, { month: 'short', day: 'numeric' })}
                tickLine={false}
                axisLine={false}
                minTickGap={30}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={42}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
              />
              <Tooltip
                labelFormatter={(value) => formatDate(value)}
                contentStyle={{
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  background: 'hsl(var(--background))',
                  color: 'hsl(var(--foreground))',
                  boxShadow: '0 8px 22px rgb(15 23 42 / 0.12)',
                }}
              />
              <Area
                type="monotone"
                dataKey="clicks"
                name="Redirects"
                stroke="#284dcc"
                fill="#284dcc"
                fillOpacity={0.12}
                strokeWidth={2.5}
                isAnimationActive={!compact}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="py-8 text-sm text-muted" role="status">
          No clicks in this period. Share a short link or choose another date range.
        </div>
      )}
    </section>
  );
}

function TrafficBreakdowns({ data }: { data: Analytics }) {
  return (
    <>
      <section className="mt-8 border-t border-border pt-6" aria-labelledby="breakdowns-title">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="breakdowns-title" className="m-0 text-lg font-semibold tracking-tight text-foreground">
            Where visits come from
          </h2>
          <span className="text-sm text-muted">Country estimates use visitor IP addresses</span>
        </div>
        <div className="grid grid-cols-1 gap-x-10 gap-y-0 sm:grid-cols-2 xl:grid-cols-4">
          {breakdowns.map(([key, title]) => {
            const rows = data.breakdowns[key] ?? [];
            const max = Math.max(1, ...rows.map((row) => row.count));
            return (
              <section key={key} className="min-w-0 border-b border-border py-4" aria-label={title}>
                <h3 className="mb-3 text-sm font-semibold text-foreground">{title}</h3>
                {rows.length ? (
                  <ul className="m-0 list-none space-y-2.5 p-0">
                    {rows.slice(0, 6).map((row) => (
                      <li key={row.name} className="min-w-0">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate text-foreground" title={row.name}>
                            {row.name}
                          </span>
                          <strong className="shrink-0 font-medium tabular-nums text-foreground">
                            {row.count.toLocaleString()}
                          </strong>
                        </div>
                        <div
                          className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-200"
                          aria-hidden="true"
                        >
                          <span
                            className="block h-full rounded-full bg-primary transition-[width] duration-300"
                            style={{ width: `${Math.max(2, (row.count / max) * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-sm text-muted">No recorded traffic.</p>
                )}
              </section>
            );
          })}
        </div>
      </section>
      <p className="mt-4 text-xs leading-5 text-muted">
        {data.estimateNote}{' '}
        <a className="underline decoration-border underline-offset-2 hover:text-foreground" href="https://db-ip.com" target="_blank" rel="noreferrer">
          IP Geolocation by DB-IP
        </a>
      </p>
    </>
  );
}

export function AnalyticsCharts({ data }: { data: Analytics }) {
  return (
    <>
      <TrafficChart data={data} compact={false} />
      <TrafficBreakdowns data={data} />
    </>
  );
}

function Metrics({ items }: { items: [string, number][] }) {
  return (
    <dl className="mb-2 grid grid-cols-1 border-y border-border sm:grid-cols-3">
      {items.map(([name, count], index) => (
        <div
          key={name}
          className={`flex min-h-[88px] flex-col justify-center py-3 sm:pr-5 ${index > 0 ? 'border-t border-border sm:border-l sm:border-t-0 sm:pl-5' : ''}`}
        >
          <dt className="text-sm font-medium text-muted">{name}</dt>
          <dd className="m-0 mt-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {count.toLocaleString()}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RecentLinks({ data }: { data: Analytics }) {
  const links = data.recentLinks ?? [];
  return (
    <section className="mt-8" aria-labelledby="recent-links-title">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 id="recent-links-title" className="m-0 text-lg font-semibold tracking-tight text-foreground">
            Recent links
          </h2>
          <p className="mb-0 mt-1 text-sm text-muted">Recently created in this workspace</p>
        </div>
        <Link className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4" to="/app/links">
          All links <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {links.length ? (
        <ul className="m-0 list-none divide-y divide-border p-0" aria-label="Recent links">
          {links.slice(0, 5).map((link) => (
            <li key={link.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(120px,0.7fr)_auto]">
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-semibold text-foreground" title={String(link.title || link.code)}>
                  {String(link.title || link.code)}
                </p>
                <p className="m-0 mt-0.5 truncate text-sm text-muted" title={String(link.destination ?? '')}>
                  {String(link.destination ?? '')}
                </p>
              </div>
              <Link className="col-start-1 row-start-2 w-fit rounded text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 sm:col-auto sm:row-auto" to="/app/links">
                /{String(link.code)}
              </Link>
              <span className="row-span-2 text-right text-sm tabular-nums text-muted sm:row-span-1">
                <strong className="block font-semibold text-foreground">{Number(link.clickCount ?? 0).toLocaleString()}</strong>
                <span>clicks</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No links yet" description="Create a short link to start tracking visits." />
      )}
    </section>
  );
}

export function Dashboard({ analyticsOnly = false }: { analyticsOnly?: boolean }) {
  const canEdit = usePermission();
  const [days, setDays] = useState('30');
  const [params] = useSearchParams();
  const from = new Date(Date.now() - Number(days) * 86400000).toISOString().slice(0, 10);
  const filters = new URLSearchParams({ from });
  const campaign = params.get('campaignId');
  if (analyticsOnly && campaign) filters.set('campaignId', campaign);
  const query = useData<Analytics>(`/${analyticsOnly ? 'analytics' : 'dashboard'}?${filters}`);
  const data = query.data?.data;
  return (
    <>
      <PageHeader
        title={analyticsOnly ? 'Analytics' : 'Overview'}
        actions={
          analyticsOnly ? (
            <select aria-label="Date range" value={days} onChange={(event) => setDays(event.target.value)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          ) : (
            canEdit && (
              <Button asChild>
                <Link to="/app/links?create=1">
                  <Plus size={16} /> Create link
                </Link>
              </Button>
            )
          )
        }
      />
      {campaign && analyticsOnly && (
        <p className="mb-5 mt-0 text-sm text-muted">
          Showing campaign traffic. <Link className="font-medium text-primary underline underline-offset-2" to="/app/analytics">Show all links</Link>
        </p>
      )}
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        data && (
          <>
            <Metrics
              items={
                analyticsOnly
                  ? [
                      ['Total clicks', data.clicks],
                      ['Estimated visitors', data.uniqueVisitors],
                      ['QR visits', data.qrClicks],
                    ]
                  : [
                      ['Total links', data.totalLinks ?? 0],
                      ['Clicks · last 30 days', data.clicks],
                      ['Active campaigns', data.activeCampaigns ?? 0],
                    ]
              }
            />
            {analyticsOnly ? (
              <>
                {data.failures > 0 && (
                  <p className="mt-4 flex items-baseline gap-2 text-sm text-foreground" role="status">
                    <strong className="tabular-nums text-red-700">{data.failures.toLocaleString()}</strong>
                    failed redirects in this period
                  </p>
                )}
                <TrafficChart data={data} />
                <TrafficBreakdowns data={data} />
              </>
            ) : (
              <RecentLinks data={data} />
            )}
          </>
        )
      )}
    </>
  );
}
