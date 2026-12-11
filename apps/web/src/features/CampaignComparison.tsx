import { useState } from 'react';
import { useData } from '../hooks/data';
import type { Row, Analytics } from '../types';
import { Loading, ErrorState } from '../components/common';
function CampaignMetrics({ id }: { id: string }) {
  const result = useData<Analytics>(`/analytics?campaignId=${id}`);
  if (result.isPending) return <Loading />;
  if (result.isError) return <ErrorState error={result.error} />;
  const d = result.data!.data;
  return (
    <div>
      <dl>
        <dt>Clicks</dt>
        <dd className="stat-value">{d.clicks.toLocaleString()}</dd>
        <dt>Estimated visitors</dt>
        <dd>{d.uniqueVisitors.toLocaleString()}</dd>
        <dt>Recorded conversions</dt>
        <dd>{d.conversions?.count ?? 'Unavailable'}</dd>
        <dt>Growth from previous period</dt>
        <dd>{d.growth === null ? 'No prior traffic' : `${d.growth.toFixed(1)}%`}</dd>
      </dl>
      <h3>Traffic sources</h3>
      {d.breakdowns.utm_source?.map((s) => (
        <div className="metric-row" key={s.name}>
          <span>{s.name}</span>
          <strong>{s.count}</strong>
        </div>
      ))}
      <h3 className="section-gap">Referrers</h3>
      {d.breakdowns.referrer?.map((s) => (
        <div className="metric-row" key={s.name}>
          <span>{s.name}</span>
          <strong>{s.count}</strong>
        </div>
      ))}
    </div>
  );
}
export function CampaignComparison() {
  const campaigns = useData<Row[]>('/campaigns');
  const [ids, setIds] = useState(['', '']);
  return (
    <section className="card section-gap">
      <h2>Compare campaigns</h2>
      <p className="muted">Compare actual activity over the last 30 days.</p>
      <div className="equal-columns">
        {ids.map((id, i) => (
          <div key={i}>
            <select
              aria-label={`Campaign ${i + 1}`}
              value={id}
              onChange={(e) => setIds((s) => s.map((value, j) => (i === j ? e.target.value : value)))}
            >
              <option value="">Select a campaign</option>
              {campaigns.data?.data.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.name)}
                </option>
              ))}
            </select>
            {id && <CampaignMetrics id={id} />}
          </div>
        ))}
      </div>
    </section>
  );
}
