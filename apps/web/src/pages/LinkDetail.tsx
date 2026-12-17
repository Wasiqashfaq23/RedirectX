import './core-workspaces.css';
import { useState } from 'react';
import { ArrowLeft, Copy, QrCode, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { usePermission } from '../hooks/permissions';
import { useData, useAction } from '../hooks/data';
import { api } from '../services/api';
import { PageHeader, Loading, ErrorState, Badge, Table, SmartForm } from '../components/common';
import { Button } from '../components/ui/button';
import { LinkForm } from '../features/LinkForm';
import { HealthHistory } from '../features/HealthHistory';
import { RuleBuilder } from '../features/RuleBuilder';
import type { LinkRecord, Row } from '../types';
export function LinkDetail() {
  const canEdit = usePermission();
  const { id } = useParams();
  const query = useData<LinkRecord>(`/links/${id}`);
  const history = useData<Row[]>(`/links/${id}/history`);
  const config = useData<{ shortBaseUrl: string }>('/config');
  const [tab, setTab] = useState('details');
  const client = useQueryClient();
  const action = useAction((changes: unknown) => api.patch(`/links/${id}`, changes), 'Link updated');
  const favorite = useAction(
    () => api.put(`/links/${id}/favorite`, { favorite: !query.data?.data.favorite }),
    'Favorite updated',
  );
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorState error={query.error} />;
  const link = query.data!.data;
  return (
    <div className="link-detail-workspace">
      <Link className="link-detail-back" to="/app/links">
        <ArrowLeft size={15} /> All links
      </Link>
      <PageHeader
        title={link.title || `/${link.code}`}
        description={link.destination}
        actions={
          <>
            <Badge>{link.effectiveStatus}</Badge>
            <Button variant="outline" asChild>
              <Link to={`/app/analytics?linkId=${id}`}>Analytics</Link>
            </Button>
            <Button variant="outline" onClick={() => favorite.mutate()}>
              {link.favorite ? 'Unfavorite' : 'Favorite'}
            </Button>
          </>
        }
      />
      {(() => {
        const shortUrl = `${link.domain?.platform === false ? `https://${link.domain.hostname}` : (config.data?.data.shortBaseUrl ?? '')}/${link.code}`;
        return (
          <div className="short-url-bar">
            <div className="short-url-value">
              <span>Short URL</span>
              <code aria-label="Short URL">{shortUrl}</code>
            </div>
            <Button
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(shortUrl).then(() => toast.success('Copied'))}
            >
              <Copy size={16} /> Copy
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (navigator.share)
                  void navigator.share({ title: link.title || link.code, url: shortUrl }).catch(() => {});
                else
                  void navigator.clipboard.writeText(shortUrl).then(() => toast.success('Copied share URL'));
              }}
            >
              <Share2 size={16} /> Share
            </Button>
            <Button variant="outline" asChild>
              <Link to={`/app/qr-codes?linkId=${id}`}>
                <QrCode size={16} /> QR code
              </Link>
            </Button>
          </div>
        );
      })()}
      <div className="actions link-detail-controls">
        <Button
          variant="outline"
          onClick={() => action.mutate({ status: link.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED' })}
        >
          {link.status === 'DISABLED' ? 'Activate' : 'Disable'}
        </Button>
        {['DRAFT', 'REJECTED'].includes(link.status) && (
          <Button
            onClick={async () => {
              await api.post(`/links/${id}/submit`);
              await client.invalidateQueries();
            }}
          >
            Submit for approval
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link to={`/app/experiments?linkId=${id}`}>Experiments</Link>
        </Button>
        {link.passwordProtected && (
          <Button variant="outline" onClick={() => action.mutate({ password: null })}>
            Remove password protection
          </Button>
        )}
      </div>
      <div className="tabs">
        {['details', 'rules', 'history', 'monitoring'].map((t) => (
          <Button
            key={t}
            variant="ghost"
            className={tab === t ? 'active' : ''}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </Button>
        ))}
      </div>
      {tab === 'details' && (
        <div className="card">
          <fieldset disabled={!canEdit}>
            <LinkForm link={link} onSaved={() => void client.invalidateQueries()} />
          </fieldset>
        </div>
      )}
      {tab === 'rules' && (
        <fieldset disabled={!canEdit}>
          <RuleBuilder linkId={link.id} />
        </fieldset>
      )}{' '}
      {tab === 'history' && (
        <>
          {history.isPending ? (
            <Loading />
          ) : history.isError ? (
            <ErrorState error={history.error} />
          ) : (
            <Table
              rows={history.data?.data ?? []}
              columns={[
                { key: 'createdAt', label: 'Date' },
                { key: 'actorId', label: 'Actor' },
                {
                  key: 'before',
                  label: 'Previous values',
                  render: (r) => (
                    <details>
                      <summary>View before</summary>
                      <pre className="code">{JSON.stringify(r.before, null, 2)}</pre>
                    </details>
                  ),
                },
                {
                  key: 'after',
                  label: 'Updated values',
                  render: (r) => (
                    <details>
                      <summary>View after</summary>
                      <pre className="code">{JSON.stringify(r.after, null, 2)}</pre>
                    </details>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
      {tab === 'monitoring' && (
        <div className="card">
          <h2>Destination monitoring</h2>
          <SmartForm
            fields={[
              { name: 'enabled', label: 'Enable health checks', type: 'checkbox' },
              {
                name: 'intervalMinutes',
                label: 'Interval in minutes',
                type: 'number',
                min: 15,
                max: 10080,
                required: true,
              },
            ]}
            initial={{
              enabled: link.healthCheck?.enabled ?? false,
              intervalMinutes: link.healthCheck?.intervalMinutes ?? 60,
            }}
            onSubmit={(d) => api.put(`/links/${id}/monitoring`, d)}
          />
          <Button
            className="section-gap"
            variant="outline"
            onClick={() => void api.post(`/links/${id}/check`)}
          >
            Check now
          </Button>
          <HealthHistory linkId={link.id} />
        </div>
      )}
    </div>
  );
}
