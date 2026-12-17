import { useState } from 'react';
import { PageHeader, Loading, ErrorState, Table, SmartForm } from '../components/common';
import { Modal } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { useData, useAction } from '../hooks/data';
import { api } from '../services/api';
import type { Row } from '../types';
import './management.css';
export function Security() {
  const query = useData<{
    alerts: Row[];
    quarantined: Row[];
    reports: Row[];
    moderation: Row[];
    reputationMode: string;
    geographyAvailable: boolean;
    geographySource?: string;
  }>('/security');
  const [selected, setSelected] = useState<{ linkId: string; reportId?: string }>();
  const action = useAction(
    (data: Record<string, unknown>) =>
      api.post(`/security/links/${selected!.linkId}/moderate`, {
        ...data,
        abuseReportId: selected!.reportId,
      }),
    'Moderation recorded',
  );
  return (
    <div className="management-page">
      <PageHeader
        title="Security & trust"
        description="Review reports, quarantine unsafe destinations, and investigate activity."
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <>
          <h2 className="management-section-heading">Abuse reports</h2>
          <Table
            rows={query.data!.data.reports}
            columns={[
              { key: 'link', label: 'Link' },
              { key: 'reason', label: 'Reason' },
              { key: 'details', label: 'Details' },
              { key: 'status', label: 'Status' },
            ]}
            actions={(r) => (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelected({ linkId: String(r.linkId), reportId: r.id })}
              >
                Review
              </Button>
            )}
          />
          <h2 className="management-section-heading section-gap">Quarantined links</h2>
          <Table
            rows={query.data!.data.quarantined}
            columns={[
              { key: 'title', label: 'Title' },
              { key: 'code', label: 'Code' },
              { key: 'destination', label: 'Destination' },
            ]}
            actions={(r) => (
              <Button variant="outline" size="sm" onClick={() => setSelected({ linkId: r.id })}>
                Review
              </Button>
            )}
          />
          <h2 className="management-section-heading section-gap">Security alerts</h2>
          <Table
            rows={query.data!.data.alerts}
            columns={[
              { key: 'type', label: 'Type' },
              { key: 'detail', label: 'Detail' },
              { key: 'createdAt', label: 'When' },
            ]}
          />
          <h2 className="management-section-heading section-gap">Moderation history</h2>
          <Table
            rows={query.data!.data.moderation}
            columns={[
              { key: 'action', label: 'Action' },
              { key: 'reason', label: 'Reason' },
              { key: 'actorId', label: 'Actor' },
              { key: 'createdAt', label: 'When' },
            ]}
          />
          <details className="management-disclosure section-gap">
            <summary>Reputation and geography configuration</summary>
            <p>
              Reputation mode:{' '}
              {query.data!.data.reputationMode === 'local'
                ? 'Local prohibited-domain rules. No external malware scan is being performed.'
                : 'Configured external reputation provider.'}{' '}
              Geography:{' '}
              {query.data!.data.geographyAvailable
                ? String(query.data!.data.geographySource ?? 'Configured source')
                : 'unavailable; countries remain unknown'}
              .{' '}
              <a href="https://db-ip.com" target="_blank" rel="noreferrer">
                IP Geolocation by DB-IP
              </a>
            </p>
          </details>
        </>
      )}
      <Modal
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) setSelected(undefined);
        }}
        title="Moderate link"
      >
        <SmartForm
          fields={[
            {
              name: 'action',
              label: 'Action',
              type: 'select',
              required: true,
              options: [
                { value: 'QUARANTINE', label: 'Quarantine' },
                { value: 'RESTORE', label: 'Restore to draft for review' },
              ],
            },
            { name: 'reason', label: 'Reason', type: 'textarea', required: true },
          ]}
          pending={action.isPending}
          onSubmit={async (d) => {
            await action.mutateAsync(d);
            setSelected(undefined);
          }}
        />
      </Modal>
    </div>
  );
}
