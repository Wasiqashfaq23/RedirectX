import './management.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ResourceManager } from '../components/ResourceManager';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { SmartForm, Confirm } from '../components/common';
import { api } from '../services/api';
import { useAction } from '../hooks/data';
import type { Row } from '../types';
export function Reports() {
  const [share, setShare] = useState('');
  const [schedule, setSchedule] = useState<Row>();
  const shareAction = useAction(
    async (id: string) =>
      setShare((await api.post<{ url: string }>(`/reports/${id}/share`, { days: 7 })).data.url),
    'Share created',
  );
  return (
    <div className="management-page">
      <ResourceManager
        title="Reports"
        description="Save filters, schedule email summaries, and issue revocable read-only links."
        path="/reports"
        allowEdit={false}
        fields={[
          { name: 'name', label: 'Report name', required: true },
          {
            name: 'filters',
            label: 'Filters (JSON)',
            type: 'json',
            hint: 'Optional from, to, interval, linkId, campaignId, qrCodeId, experimentId.',
          },
        ]}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'createdAt', label: 'Created' },
          {
            key: 'schedules',
            label: 'Schedules',
            render: (r) => (
              <div className="report-actions-list">
                {(r.schedules as Row[]).map((s) => (
                  <p key={s.id}>
                    {String(s.recipient)} · every {String(s.intervalDays)} days{' '}
                    <Confirm
                      title="Remove schedule?"
                      description="Future report emails will stop."
                      onConfirm={() => api.delete(`/reports/schedules/${s.id}`)}
                    >
                      Remove
                    </Confirm>
                  </p>
                ))}
              </div>
            ),
          },
          {
            key: 'shares',
            label: 'Shared links',
            render: (r) => (
              <div className="report-actions-list">
                {(r.shares as Row[]).map((s) => (
                  <p key={s.id}>
                    {s.revokedAt ? 'Revoked' : `Expires ${s.expiresAt}`}{' '}
                    {!s.revokedAt && (
                      <Confirm
                        title="Revoke share?"
                        description="Anyone with this link will lose access."
                        onConfirm={() => api.delete(`/reports/shares/${s.id}`)}
                      >
                        Revoke
                      </Confirm>
                    )}
                  </p>
                ))}
              </div>
            ),
          },
        ]}
        actions={(r) => (
          <>
            <Button size="sm" asChild variant="outline">
              <Link to={`/app/analytics?${new URLSearchParams(r.filters as Record<string, string>)}`}>
                Open
              </Link>
            </Button>
            <Button size="sm" variant="outline" onClick={() => shareAction.mutate(r.id)}>
              Share for 7 days
            </Button>
            <Button size="sm" variant="outline" onClick={() => setSchedule(r)}>
              Schedule email
            </Button>
          </>
        )}
      />
      <Modal
        open={!!share}
        onOpenChange={(v) => {
          if (!v) setShare('');
        }}
        title="Shared read-only report"
      >
        <p>Anyone with this link can read the selected report until it expires or is revoked.</p>
        <input aria-label="Shared report URL" readOnly value={share} />
        <Button onClick={() => void navigator.clipboard.writeText(share)}>Copy link</Button>
      </Modal>
      <Modal
        open={!!schedule}
        onOpenChange={(v) => {
          if (!v) setSchedule(undefined);
        }}
        title="Schedule report"
      >
        <SmartForm
          fields={[
            { name: 'recipient', label: 'Recipient email', type: 'email', required: true },
            { name: 'intervalDays', label: 'Every N days', type: 'number', min: 1, max: 90, required: true },
          ]}
          initial={{ intervalDays: 7 }}
          onSubmit={async (d) => {
            await api.post(`/reports/${schedule!.id}/schedules`, d);
            setSchedule(undefined);
          }}
        />
      </Modal>
    </div>
  );
}
