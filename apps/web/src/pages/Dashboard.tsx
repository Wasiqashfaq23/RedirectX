import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, ArrowUpRight, Download } from 'lucide-react';
import { useData, useMe } from '../hooks/data';
import { download } from '../services/api';
import { PageHeader, Loading, ErrorState, Empty, Badge, Table } from '../components/common';
import { Button } from '../components/ui/button';
import type { Analytics } from '../types';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';
export function AnalyticsCharts({ data }: { data: Analytics }) {
  return (
    <>
      <div className="card section-gap">
        <div className="page-header">
          <h2>Traffic over time</h2>
          <span className="muted">Successful redirects</span>
        </div>
        {data.series.length ? (
          <div className="chart" role="img" aria-label={`Traffic trend: ${data.clicks} total clicks`}>
            <ResponsiveContainer>
              <AreaChart data={data.series}>
                <CartesianGrid vertical={false} stroke="var(--hover)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => formatDate(v, { month: 'short', day: 'numeric' })}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={30}
                />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip labelFormatter={(v) => formatDate(v)} />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  stroke="#2563eb"
                  fill="#2563eb"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty
            title="Your first click starts the story"
            description="Share a link to see actual traffic here."
          />
        )}
      </div>
      <div className="three-column">
        {[
          'country',
          'region',
          'device',
          'referrer',
          'browser',
          'os',
          'variantId',
          'ruleId',
          'destination',
          'utm_source',
          'utm_medium',
          'utm_campaign',
          'utm_term',
          'utm_content',
          'campaignId',
          'qrCodeId',
        ].map((key) => (
          <div className="card" key={key}>
            <h2>
              {
                {
                  country: 'Geography · estimated',
                  region: 'Regions · estimated',
                  device: 'Devices',
                  referrer: 'Referrers',
                  browser: 'Browsers',
                  os: 'Operating systems',
                  variantId: 'Experiment variants',
                  ruleId: 'Routing rules',
                  destination: 'Destinations',
                  utm_source: 'UTM source',
                  utm_medium: 'UTM medium',
                  utm_campaign: 'UTM campaign',
                  utm_term: 'UTM term',
                  utm_content: 'UTM content',
                  campaignId: 'Campaigns',
                  qrCodeId: 'QR code scans',
                }[key]
              }
            </h2>
            {data.breakdowns[key]?.length ? (
              <div className="metric-list">
                {data.breakdowns[key].slice(0, 6).map((row) => (
                  <div key={row.name}>
                    <div className="metric-row">
                      <span className="truncate">{row.name}</span>
                      <strong>{row.count.toLocaleString()}</strong>
                    </div>
                    <div className="metric-bar">
                      <span
                        style={{ width: `${Math.max(1, (row.count / Math.max(1, data.clicks)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">No recorded traffic.</p>
            )}
          </div>
        ))}
      </div>
      <p className="muted">
        <small>
          {data.estimateNote}{' '}
          <a href="https://db-ip.com" target="_blank" rel="noreferrer">
            IP Geolocation by DB-IP
          </a>
        </small>
      </p>
    </>
  );
}
export function Dashboard({ analyticsOnly = false }: { analyticsOnly?: boolean }) {
  const [days, setDays] = useState('30');
  const [params] = useSearchParams();
  const [interval, setInterval] = useState('day');
  const from = new Date(Date.now() - Number(days) * 86400000).toISOString().slice(0, 10);
  const filter = new URLSearchParams({ from, interval });
  for (const key of ['linkId', 'qrCodeId', 'campaignId', 'experimentId'])
    if (params.get(key)) filter.set(key, params.get(key)!);
  const path = `/${analyticsOnly ? 'analytics' : 'dashboard'}?${filter}`;
  const me = useMe();
  // Unverified accounts cannot read workspace data yet; skip the request and explain instead of erroring.
  const verified = !!me.data?.data.emailVerified;
  const query = useData<Analytics>(path, verified);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const custom = useData<Analytics>(
    `/analytics?${filter}&from=${customFrom}&to=${customTo}`,
    !!customFrom && !!customTo,
  );
  const selected = customFrom && customTo ? custom : query;
  const exportData = (format: string) =>
    download(
      `/analytics?${filter}${customFrom && customTo ? `&from=${customFrom}&to=${customTo}` : ''}&format=${format}`,
      `scalelink-analytics.${format}`,
    ).catch((e) => toast.error(e.message));
  return (
    <>
      <PageHeader
        title={analyticsOnly ? 'Analytics' : 'Overview'}
        description={
          analyticsOnly
            ? 'Understand how people find and use your links.'
            : 'Your workspace at a glance. Every metric comes from your links.'
        }
        actions={
          <>
            <select aria-label="Date range" value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            {!analyticsOnly && (
              <Button asChild>
                <Link to="/app/links?create=1">
                  <Plus size={16} />
                  Create link
                </Link>
              </Button>
            )}
          </>
        }
      />
      {analyticsOnly && (
        <div className="filters">
          <label>
            From
            <input
              aria-label="From date"
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
          </label>
          <label>
            To
            <input
              aria-label="To date"
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </label>
          <select
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
            aria-label="Aggregation interval"
          >
            {['hour', 'day', 'week', 'month'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {['csv', 'json', 'pdf'].map((f) => (
            <Button key={f} variant="outline" onClick={() => void exportData(f)}>
              <Download size={15} />
              {f.toUpperCase()}
            </Button>
          ))}
          <Button asChild variant="outline">
            <Link to="/app/reports">Saved reports</Link>
          </Button>
        </div>
      )}
      {me.data && !verified ? (
        <Empty
          title="Verify your email to see your dashboard"
          description="Open the verification link we emailed you. Your workspace statistics appear here afterwards."
        />
      ) : selected.isPending ? (
        <Loading />
      ) : selected.isError ? (
        <ErrorState error={selected.error} retry={() => void selected.refetch()} />
      ) : (
        selected.data &&
        (() => {
          const d = selected.data.data;
          const stats = analyticsOnly
            ? [
                ['Successful clicks', d.clicks],
                ['Estimated visitors', d.uniqueVisitors],
                ['Repeat visits', d.repeatVisits],
                ['Conversions', d.conversions?.count ?? 'Unavailable'],
              ]
            : [
                ['Total links', d.totalLinks],
                ['Total clicks', d.clicks],
                ['Estimated visitors', d.uniqueVisitors],
                ['Click growth', d.growth === null ? '—' : `${d.growth.toFixed(1)}%`],
              ];
          return (
            <>
              <div className="stats-grid">
                {stats.map(([label, value]) => (
                  <div className="stat" key={String(label)}>
                    <span className="stat-label">{label}</span>
                    <strong className="stat-value">
                      {typeof value === 'number' ? value.toLocaleString() : value}
                    </strong>
                    <small>
                      {label === 'Click growth'
                        ? 'Compared with previous period'
                        : label === 'Total links'
                          ? 'Workspace total'
                          : 'Selected date range'}
                    </small>
                  </div>
                ))}
              </div>
              {!analyticsOnly && (
                <div className="filters section-gap">
                  {['ACTIVE', 'EXPIRED', 'DISABLED', 'ARCHIVED', 'SCHEDULED', 'DRAFT']
                    .map((status) => [status, d.statuses?.[status] ?? 0] as const)
                    .map(([status, count]) => (
                      <Link key={status} to={`/app/links?status=${status}`}>
                        <Badge>{status}</Badge> {count}
                      </Link>
                    ))}
                  <span className="muted">
                    {d.activeCampaigns} active campaigns · {d.brokenDestinations} broken destinations ·{' '}
                    {d.pendingApprovals} pending approvals · {d.qrClicks} QR visits
                  </span>
                </div>
              )}
              <AnalyticsCharts data={d} />
              {!analyticsOnly && (
                <section className="card">
                  <h2>Recent links</h2>
                  <Table
                    rows={d.recentLinks ?? []}
                    columns={[
                      {
                        key: 'title',
                        label: 'Link',
                        render: (r) => <Link to={`/app/links/${r.id}`}>{String(r.title || r.code)}</Link>,
                      },
                      { key: 'destination', label: 'Destination' },
                      { key: 'status', label: 'Status', render: (r) => <Badge>{String(r.status)}</Badge> },
                      { key: 'clickCount', label: 'Total clicks' },
                    ]}
                  />
                </section>
              )}
              <div className="equal-columns">
                <div className="card">
                  <h2>Top-performing links</h2>
                  {d.topLinks.length ? (
                    d.topLinks.map((l) => (
                      <div className="metric-row" key={l.id}>
                        <Link to={`/app/links/${l.id}`}>
                          {l.title || `/${l.code}`} <ArrowUpRight size={12} />
                        </Link>
                        <strong>{l.clicks}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="muted">No clicks recorded in this period.</p>
                  )}
                </div>
                {!analyticsOnly && (
                  <div className="card">
                    <h2>Recent activity</h2>
                    {d.recentActivity?.length ? (
                      d.recentActivity.map((a) => (
                        <p key={a.id}>
                          <strong>{String(a.action).replaceAll('.', ' ')}</strong>
                          <br />
                          <small className="muted">{formatDate(String(a.createdAt))}</small>
                        </p>
                      ))
                    ) : (
                      <p className="muted">Workspace activity will appear here.</p>
                    )}
                  </div>
                )}
              </div>
            </>
          );
        })()
      )}
    </>
  );
}
